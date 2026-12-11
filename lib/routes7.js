'use strict';
const crypto = require('node:crypto');
const C = require('./core');
const R6 = require('./routes6');

// The bridge accepts structured transaction fields only. Message text never reaches the
// server: filtering, parsing and OTP detection all happen on the phone.
const ALLOWED_KEYS = new Set(['id', 'kind', 'amount', 'merchant', 'last4', 'received_at', 'sender_label']);
const FORBIDDEN_KEYS = ['body', 'text', 'message', 'preview', 'sms', 'raw'];

function hasRawText(m) {
  if (!m || typeof m !== 'object') return true;
  for (const k of Object.keys(m)) {
    if (FORBIDDEN_KEYS.includes(k.toLowerCase())) return true;
    if (!ALLOWED_KEYS.has(k)) return true; // unknown fields are refused, not silently stored
  }
  return false;
}

async function createDevice(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const name = C.clean(body.name, 60) || 'هاتف';
  const token = crypto.randomBytes(24).toString('hex');
  const id = C.newId('dv');
  await C.db.q('INSERT INTO fin_devices (id, space_id, name, token_hash, revoked, created_at) VALUES (?,?,?,?,0,?)',
    [id, user.space_id, name, C.hashToken(token), C.nowIso()]);
  C.json(res, 201, { id, name, token, note: 'store this token on the phone; it is shown once' });
}

async function listDevices(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q('SELECT id, name, last_seen, revoked, created_at FROM fin_devices WHERE space_id = ? ORDER BY created_at DESC', [user.space_id]);
  C.json(res, 200, { devices: rows });
}

async function revokeDevice(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  await C.db.q('UPDATE fin_devices SET revoked = 1 WHERE id = ? AND space_id = ?', [String(req.params.id || ''), user.space_id]);
  C.json(res, 200, { revoked: String(req.params.id || '') });
}

// POST /api/bank/sms  (device token in X-Device-Token, HTTPS only, structured fields only)
async function ingest(req, res) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || (req.socket.encrypted ? 'https' : 'http');
  if (proto !== 'https' && process.env.ALLOW_HTTP_INGEST !== '1') return C.fail(res, 400, 'https_required');
  const token = String(req.headers['x-device-token'] || '');
  if (!token) return C.fail(res, 401, 'device_token_required');
  const { rows } = await C.db.q('SELECT id, space_id, revoked FROM fin_devices WHERE token_hash = ?', [C.hashToken(token)]);
  const dev = rows[0];
  if (!dev || dev.revoked) return C.fail(res, 401, 'device_unauthorized');
  const body = await C.readBody(req);
  const msgs = Array.isArray(body.messages) ? body.messages.slice(0, 100) : [];
  if (!msgs.length) return C.fail(res, 400, 'no_messages');
  // refuse anything that carries message text or unexpected fields
  for (const m of msgs) {
    if (hasRawText(m)) return C.fail(res, 400, 'raw_text_not_accepted');
  }

  const cats = (await C.db.q('SELECT id, name_ar, name_en, kind FROM fin_categories WHERE space_id = ? AND archived = 0', [dev.space_id])).rows;
  const acc = (await C.db.q('SELECT id FROM fin_accounts WHERE space_id = ? AND system = 0 AND archived = 0 ORDER BY sort ASC LIMIT 1', [dev.space_id])).rows[0];
  let posted = 0, duplicates = 0, review = 0, skipped = 0;

  for (const m of msgs) {
    const kind = m.kind === 'credit' ? 'credit' : m.kind === 'debit' ? 'debit' : null;
    const amount = Number(m.amount);
    if (!kind || !Number.isFinite(amount) || amount <= 0) { review++; continue; }
    const key = crypto.createHash('sha256')
      .update([dev.id, String(m.id || ''), kind, amount, String(m.merchant || ''), String(m.received_at || '')].join('|'))
      .digest('hex').slice(0, 40);
    const seen = await C.db.q('SELECT id FROM fin_sms_messages WHERE space_id = ? AND msg_key = ?', [dev.space_id, key]);
    if (seen.rows.length) { skipped++; continue; }
    const receivedAt = C.validDate(String(m.received_at || '').slice(0, 10)) || C.today();
    const merchant = C.clean(m.merchant, 80) || (kind === 'credit' ? 'إيداع من البنك' : 'حركة بنكية');
    const last4 = /^\d{4}$/.test(String(m.last4 || '')) ? String(m.last4) : '';
    const base = { id: C.newId('sm'), space_id: dev.space_id, device_id: dev.id, msg_key: key, sender: C.clean(m.sender_label, 40), received_at: receivedAt, created_at: C.nowIso() };

    // dedupe against statement imports and other entries: same amount within 2 days
    const near = await C.db.q(
      `SELECT id FROM fin_journal_entries
        WHERE space_id = ? AND status = 'posted' AND total = ?
          AND entry_date BETWEEN date(?, '-2 day') AND date(?, '+2 day') LIMIT 1`,
      [dev.space_id, amount, receivedAt, receivedAt]
    );
    if (near.rows.length) {
      duplicates++;
      await C.db.q(
        'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, status, note, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
        [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, kind, amount, merchant, last4, 'duplicate', 'matches_existing_entry', base.created_at]
      );
      continue;
    }
    if (!acc) {
      review++;
      await C.db.q(
        'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, status, note, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
        [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, kind, amount, merchant, last4, 'needs_review', 'no_account', base.created_at]
      );
      continue;
    }
    const type = kind === 'credit' ? 'income' : 'expense';
    const cat = R6.suggestCategory(merchant, cats.filter((c) => c.kind === type));
    const equity = await C.equityAccount(dev.space_id);
    const out = await C.postEntry({
      spaceId: dev.space_id, type, entryDate: receivedAt, description: merchant, categoryId: cat ? cat.id : null,
      note: 'رسالة بنك' + (last4 ? ' •' + last4 : ''), idem: 'sms:' + key, currency: 'SAR', createdBy: null,
      lines: type === 'income'
        ? [{ account_id: acc.id, debit: amount }, { account_id: equity, credit: amount }]
        : [{ account_id: equity, debit: amount }, { account_id: acc.id, credit: amount }],
    });
    posted++;
    await C.db.q(
      'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, entry_id, status, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
      [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, kind, amount, merchant, last4, out.id, 'posted', base.created_at]
    );
  }
  await C.db.q('UPDATE fin_devices SET last_seen = ? WHERE id = ?', [C.nowIso(), dev.id]);
  // audit: keep exactly what the device sent (structured fields only, no message text)
  await C.db.q('INSERT INTO fin_ingest_log (id, space_id, device_id, body_json, created_at) VALUES (?,?,?,?,?)',
    [C.newId('il'), dev.space_id, dev.id, JSON.stringify(msgs).slice(0, 4000), C.nowIso()]);
  C.json(res, 200, { accepted: msgs.length, posted, duplicates, review, skipped });
}

async function inbox(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT id, sender, received_at, parsed, kind, amount, merchant, last4, entry_id, status, note, created_at
       FROM fin_sms_messages WHERE space_id = ? ORDER BY created_at DESC LIMIT 60`, [user.space_id]
  );
  C.json(res, 200, { messages: rows });
}

// the last payloads the server actually received, for audit
async function ingestLog(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q('SELECT device_id, body_json, created_at FROM fin_ingest_log WHERE space_id = ? ORDER BY created_at DESC LIMIT 5', [user.space_id]);
  C.json(res, 200, { entries: rows.map((r) => ({ device_id: r.device_id, created_at: r.created_at, payload: JSON.parse(r.body_json) })) });
}

module.exports = { createDevice, listDevices, revokeDevice, ingest, inbox, ingestLog };
