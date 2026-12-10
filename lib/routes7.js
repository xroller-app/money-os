'use strict';
const crypto = require('node:crypto');
const C = require('./core');
const R6 = require('./routes6');

const RAJHI = /الراجحي|al\s*rajhi/i;

function mask(text) {
  return String(text || '').replace(/\d/g, '•').slice(0, 120);
}

function parseRajhi(body) {
  const t = String(body || '').replace(/\u200f|\u200e/g, '');
  if (!RAJHI.test(t)) return { ok: false, reason: 'not_rajhi' };
  const amounts = (t.match(/\d[\d,]*(?:\.\d{1,2})?/g) || []).map((x) => x.replace(/,/g, ''));
  if (amounts.length < 1) return { ok: false, reason: 'no_amount' };
  const kind = /خصم|شراء|سحب|دفع|مدين|purchase|debited|withdraw/i.test(t) ? 'debit'
    : /إيداع|ايداع|راتب|أضيف|اضيف|دائن|credit|deposited|salary/i.test(t) ? 'credit'
      : null;
  if (!kind) return { ok: false, reason: 'no_kind' };
  // the amount is the first number that is not part of a card/account tail
  const amountRaw = amounts.find((a) => Number(a) > 0) || null;
  const amount = amountRaw ? C.parseAmount(amountRaw) : null;
  if (!amount) return { ok: false, reason: 'no_amount' };
  const m4 = t.match(/(?:\*{2,}|x{2,}|\.{2,})\s*(\d{4})/) || t.match(/المنتهية\s*ب[ـ]?\s*(\d{4})/) || t.match(/(\d{4})\s*$/);
  let merchant = '';
  const mm = t.match(/(?:لدى|عند|من)\s+([^.,;]+?)(?:\.|,|$)/);
  if (mm) merchant = mm[1].trim().slice(0, 80);
  if (!merchant) {
    const m2 = t.match(/(?:شراء|خصم|دفع)\s*(?:بمبلغ|مبلغ)?\s*[\d,.]+\s*(?:ر\.?س|ريال)?\s*(?:من)?\s*([^.,;]+)/);
    if (m2) merchant = m2[1].trim().slice(0, 80);
  }
  return { ok: true, kind, amount, merchant: merchant || (kind === 'credit' ? 'إيداع من البنك' : 'حركة بنكية'), last4: m4 ? m4[1] : '' };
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

// POST /api/bank/sms  (device token in X-Device-Token, HTTPS only)
async function ingest(req, res) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || (req.socket.encrypted ? 'https' : 'http');
  if (proto !== 'https' && process.env.ALLOW_HTTP_INGEST !== '1') return C.fail(res, 400, 'https_required');
  const token = String(req.headers['x-device-token'] || '');
  if (!token) return C.fail(res, 401, 'device_token_required');
  const { rows } = await C.db.q('SELECT id, space_id, revoked FROM fin_devices WHERE token_hash = ?', [C.hashToken(token)]);
  const dev = rows[0];
  if (!dev || dev.revoked) return C.fail(res, 401, 'device_unauthorized');
  const body = await C.readBody(req);
  const msgs = Array.isArray(body.messages) ? body.messages.slice(0, 100) : (body.body ? [body] : []);
  if (!msgs.length) return C.fail(res, 400, 'no_messages');

  const cats = (await C.db.q('SELECT id, name_ar, name_en, kind FROM fin_categories WHERE space_id = ? AND archived = 0', [dev.space_id])).rows;
  const acc = (await C.db.q('SELECT id FROM fin_accounts WHERE space_id = ? AND system = 0 AND archived = 0 ORDER BY sort ASC LIMIT 1', [dev.space_id])).rows[0];
  let posted = 0, duplicates = 0, review = 0, skipped = 0;

  for (const m of msgs) {
    const key = crypto.createHash('sha256').update(String(dev.id) + '|' + String(m.id || '') + '|' + String(m.body || '')).digest('hex').slice(0, 40);
    const seen = await C.db.q('SELECT id FROM fin_sms_messages WHERE space_id = ? AND msg_key = ?', [dev.space_id, key]);
    if (seen.rows.length) { skipped++; continue; }
    const p = parseRajhi(m.body);
    const receivedAt = C.validDate(String(m.received_at || '').slice(0, 10)) || C.today();
    const base = {
      id: C.newId('sm'), space_id: dev.space_id, device_id: dev.id, msg_key: key,
      sender: C.clean(m.sender, 40), received_at: receivedAt, created_at: C.nowIso(),
    };
    if (!p.ok) {
      review++;
      await C.db.q(
        'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, status, note, preview, created_at) VALUES (?,?,?,?,?,?,0,?,?,?,?)',
        [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, 'needs_review', p.reason, mask(m.body), base.created_at]
      );
      continue;
    }
    // dedupe against statement imports and other entries: same amount within 2 days
    const near = await C.db.q(
      `SELECT id FROM fin_journal_entries
        WHERE space_id = ? AND status = 'posted' AND total = ?
          AND entry_date BETWEEN date(?, '-2 day') AND date(?, '+2 day') LIMIT 1`,
      [dev.space_id, p.amount, receivedAt, receivedAt]
    );
    if (near.rows.length) {
      duplicates++;
      await C.db.q(
        'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, status, note, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
        [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, p.kind, p.amount, p.merchant, p.last4, 'duplicate', 'matches_existing_entry', base.created_at]
      );
      continue;
    }
    if (!acc) {
      review++;
      await C.db.q(
        'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, status, note, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
        [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, p.kind, p.amount, p.merchant, p.last4, 'needs_review', 'no_account', base.created_at]
      );
      continue;
    }
    const type = p.kind === 'credit' ? 'income' : 'expense';
    const cat = R6.suggestCategory(p.merchant, cats.filter((c) => c.kind === type));
    const equity = await C.equityAccount(dev.space_id);
    const out = await C.postEntry({
      spaceId: dev.space_id, type, entryDate: receivedAt, description: p.merchant, categoryId: cat ? cat.id : null,
      note: 'رسالة بنك' + (p.last4 ? ' •' + p.last4 : ''), idem: 'sms:' + key, currency: 'SAR', createdBy: null,
      lines: type === 'income'
        ? [{ account_id: acc.id, debit: p.amount }, { account_id: equity, credit: p.amount }]
        : [{ account_id: equity, debit: p.amount }, { account_id: acc.id, credit: p.amount }],
    });
    posted++;
    await C.db.q(
      'INSERT INTO fin_sms_messages (id, space_id, device_id, msg_key, sender, received_at, parsed, kind, amount, merchant, last4, entry_id, status, created_at) VALUES (?,?,?,?,?,?,1,?,?,?,?,?,?,?)',
      [base.id, base.space_id, base.device_id, base.msg_key, base.sender, base.received_at, p.kind, p.amount, p.merchant, p.last4, out.id, 'posted', base.created_at]
    );
  }
  await C.db.q('UPDATE fin_devices SET last_seen = ? WHERE id = ?', [C.nowIso(), dev.id]);
  C.json(res, 200, { accepted: msgs.length, posted, duplicates, review, skipped });
}

async function inbox(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT id, sender, received_at, parsed, kind, amount, merchant, last4, entry_id, status, note, preview, created_at
       FROM fin_sms_messages WHERE space_id = ? ORDER BY created_at DESC LIMIT 60`, [user.space_id]
  );
  C.json(res, 200, { messages: rows });
}

module.exports = { createDevice, listDevices, revokeDevice, ingest, inbox, parseRajhi };
