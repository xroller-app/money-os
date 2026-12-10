'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const C = require('./core');
const { fmtMinor } = require('./money');

const PORT = Number(process.env.PORT || 10000);
const PUBLIC_DIR = path.join(__dirname, 'public');

// ---------------- auth routes ----------------
async function signup(req, res) {
  const ip = C.clientIp(req);
  if (!C.rateLimit('signup:' + ip, 20, 60 * 60 * 1000)) return C.fail(res, 429, 'too_many_requests');
  const body = await C.readBody(req);
  const name = C.clean(body.name, 80);
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!name || name.length < 2) return C.fail(res, 400, 'name_required');
  if (!C.isEmail(email)) return C.fail(res, 400, 'email_invalid');
  if (password.length < 8) return C.fail(res, 400, 'password_short');
  const existing = await C.db.q('SELECT id FROM fin_users WHERE email = ?', [email]);
  if (existing.rows.length) return C.fail(res, 409, 'email_taken');
  const id = C.newId('u');
  const t = C.nowIso();
  await C.db.q('INSERT INTO fin_users (id, email, name, pass_hash, lang, currency, created_at) VALUES (?,?,?,?,?,?,?)',
    [id, email, name, C.hashPassword(password), body.lang === 'en' ? 'en' : 'ar', 'SAR', t]);
  const spaceId = await C.seedSpace(id, name);
  const token = C.newToken();
  await C.db.q('INSERT INTO fin_sessions (token_hash, user_id, created_at, expires_at, space_id) VALUES (?,?,?,?,?)',
    [C.hashToken(token), id, t, new Date(Date.now() + 30 * 864e5).toISOString(), spaceId]);
  C.setSessionCookie(res, token);
  C.json(res, 201, { user: { id, name, email, lang: body.lang === 'en' ? 'en' : 'ar', currency: 'SAR' }, space_id: spaceId });
}

async function login(req, res) {
  const ip = C.clientIp(req);
  if (!C.rateLimit('login:' + ip, 30, 15 * 60 * 1000)) return C.fail(res, 429, 'too_many_requests');
  const body = await C.readBody(req);
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!email || !password) return C.fail(res, 400, 'credentials_required');
  const { rows } = await C.db.q('SELECT id, name, email, pass_hash, lang, currency FROM fin_users WHERE email = ?', [email]);
  const user = rows[0];
  const ok = user && C.verifyPassword(password, user.pass_hash);
  if (!ok) {
    if (C.rateLimit('loginfail:' + ip, 10, 15 * 60 * 1000)) return C.fail(res, 401, 'invalid_credentials');
    return C.fail(res, 429, 'too_many_requests');
  }
  const spaceId = await C.spaceFor({ id: user.id, space_id: null });
  const token = C.newToken();
  const t = C.nowIso();
  await C.db.q('INSERT INTO fin_sessions (token_hash, user_id, created_at, expires_at, space_id) VALUES (?,?,?,?,?)',
    [C.hashToken(token), user.id, t, new Date(Date.now() + 30 * 864e5).toISOString(), spaceId]);
  C.setSessionCookie(res, token);
  C.json(res, 200, { user: { id: user.id, name: user.name, email: user.email, lang: user.lang, currency: user.currency }, space_id: spaceId });
}

async function logout(req, res) {
  const cookies = (req.headers.cookie || '');
  const m = cookies.match(new RegExp(C_COOKIE + '=([^;]+)'));
  if (m) await C.db.q('DELETE FROM fin_sessions WHERE token_hash = ?', [C.hashToken(decodeURIComponent(m[1]))]);
  C.clearSessionCookie(res);
  C.json(res, 200, { ok: true });
}
const C_COOKIE = 'fin_sid';

async function me(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q('SELECT id, name, email, lang, currency FROM fin_users WHERE id = ?', [user.id]);
  C.json(res, 200, { user: rows[0], space_id: user.space_id });
}

async function updateMe(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const sets = [];
  const args = [];
  if (body.name !== undefined) {
    const name = C.clean(body.name, 80);
    if (name.length < 2) return C.fail(res, 400, 'name_required');
    sets.push('name = ?'); args.push(name);
  }
  if (body.email !== undefined) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!C.isEmail(email)) return C.fail(res, 400, 'email_invalid');
    const { rows } = await C.db.q('SELECT id FROM fin_users WHERE lower(email) = ? AND id <> ?', [email, user.id]);
    if (rows.length) return C.fail(res, 409, 'email_taken');
    sets.push('email = ?'); args.push(email);
  }
  if (body.lang !== undefined) {
    if (!['ar', 'en'].includes(body.lang)) return C.fail(res, 400, 'lang_invalid');
    sets.push('lang = ?'); args.push(body.lang);
  }
  if (body.currency !== undefined) {
    const cur = String(body.currency || '').toUpperCase();
    if (!/^[A-Z]{3}$/.test(cur)) return C.fail(res, 400, 'currency_invalid');
    sets.push('currency = ?'); args.push(cur);
  }
  if (!sets.length) return C.fail(res, 400, 'nothing_to_update');
  args.push(user.id);
  await C.db.q('UPDATE fin_users SET ' + sets.join(', ') + ' WHERE id = ?', args);
  const { rows } = await C.db.q('SELECT id, name, email, lang, currency FROM fin_users WHERE id = ?', [user.id]);
  C.json(res, 200, { user: rows[0] });
}

async function changePassword(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const current = String(body.current || '');
  const next = String(body.next || '');
  if (next.length < 8) return C.fail(res, 400, 'password_short');
  const { rows } = await C.db.q('SELECT pass_hash FROM fin_users WHERE id = ?', [user.id]);
  if (!rows[0] || !C.verifyPassword(current, rows[0].pass_hash)) return C.fail(res, 403, 'invalid_credentials');
  await C.db.q('UPDATE fin_users SET pass_hash = ? WHERE id = ?', [C.hashPassword(next), user.id]);
  await C.db.q('DELETE FROM fin_sessions WHERE user_id = ? AND token_hash <> ?', [user.id, hashTokenOf(req)]);
  C.json(res, 200, { ok: true });
}

function hashTokenOf(req) {
  const m = (req.headers.cookie || '').match(new RegExp(C_COOKIE + '=([^;]+)'));
  return m ? C.hashToken(decodeURIComponent(m[1])) : '';
}

// ---------------- accounts ----------------
async function listAccounts(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT a.id, a.name, a.type, a.sort,
            COALESCE((SELECT SUM(l.debit - l.credit) FROM fin_journal_lines l
                       JOIN fin_journal_entries e ON e.id = l.entry_id
                      WHERE l.account_id = a.id AND e.status = 'posted'), 0) AS balance,
            (SELECT COUNT(*) FROM fin_journal_lines l
               JOIN fin_journal_entries e ON e.id = l.entry_id
              WHERE l.account_id = a.id AND e.status = 'posted') AS lines
       FROM fin_accounts a
      WHERE a.space_id = ? AND a.system = 0 AND a.archived = 0
      ORDER BY a.sort ASC, a.created_at ASC`,
    [user.space_id]
  );
  C.json(res, 200, { accounts: rows });
}

async function createAccount(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const idem = C.clean(req.headers['idempotency-key'] || body.idem || '', 120) || null;
  if (idem) {
    const dup = await C.db.q('SELECT id FROM fin_accounts WHERE space_id = ? AND idem = ?', [user.space_id, idem]);
    if (dup.rows.length) return C.json(res, 200, { id: dup.rows[0].id, duplicate: true });
  }
  const name = C.clean(body.name, 60);
  if (!name) return C.fail(res, 400, 'name_required');
  const type = C.ACCOUNT_TYPES.includes(body.type) ? body.type : 'cash';
  const opening = C.parseAmount(body.opening || '0');
  if (opening === null) return C.fail(res, 400, 'amount_invalid');
  const { rows } = await C.db.q('SELECT COALESCE(MAX(sort), -1) AS m FROM fin_accounts WHERE space_id = ?', [user.space_id]);
  const id = C.newId('ac');
  await C.db.q('INSERT INTO fin_accounts (id, space_id, name, type, system, idem, archived, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    [id, user.space_id, name, type, 0, idem, 0, (rows[0].m || 0) + 1, C.nowIso()]);
  if (opening !== 0) {
    const equity = await C.equityAccount(user.space_id);
    const abs = Math.abs(opening);
    const lines = opening > 0
      ? [{ account_id: id, debit: abs }, { account_id: equity, credit: abs }]
      : [{ account_id: id, credit: abs }, { account_id: equity, debit: abs }];
    await C.postEntry({
      spaceId: user.space_id, type: 'opening', entryDate: C.today(),
      description: 'رصيد افتتاحي - ' + name, lines, currency: 'SAR', createdBy: user.id,
      idem: idem ? 'opening:' + idem : null,
    });
  }
  C.json(res, 201, { id });
}

async function updateAccount(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = req.params.id;
  const body = await C.readBody(req);
  const own = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND system = 0', [id, user.space_id]);
  if (!own.rows.length) return C.fail(res, 404, 'not_found');
  const sets = [];
  const args = [];
  if (body.name !== undefined) {
    const name = C.clean(body.name, 60);
    if (!name) return C.fail(res, 400, 'name_required');
    sets.push('name = ?'); args.push(name);
  }
  if (body.type !== undefined) {
    if (!C.ACCOUNT_TYPES.includes(body.type)) return C.fail(res, 400, 'type_invalid');
    sets.push('type = ?'); args.push(body.type);
  }
  if (body.opening !== undefined) return C.fail(res, 400, 'balance_is_ledger_only');
  if (!sets.length) return C.fail(res, 400, 'nothing_to_update');
  args.push(id, user.space_id);
  await C.db.q('UPDATE fin_accounts SET ' + sets.join(', ') + ' WHERE id = ? AND space_id = ?', args);
  C.json(res, 200, { ok: true });
}

async function archiveAccount(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = req.params.id;
  const own = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND system = 0', [id, user.space_id]);
  if (!own.rows.length) return C.fail(res, 404, 'not_found');
  const active = await C.db.q('SELECT COUNT(*) AS n FROM fin_accounts WHERE space_id = ? AND archived = 0 AND system = 0', [user.space_id]);
  if (active.rows[0].n <= 1) return C.fail(res, 400, 'last_account');
  const bal = await C.db.q(
    `SELECT COALESCE(SUM(l.debit - l.credit), 0) AS b FROM fin_journal_lines l
       JOIN fin_journal_entries e ON e.id = l.entry_id
      WHERE l.account_id = ? AND e.status = 'posted'`, [id]);
  if (Number(bal.rows[0].b) !== 0) return C.fail(res, 400, 'account_not_empty');
  await C.db.q('UPDATE fin_accounts SET archived = 1 WHERE id = ? AND space_id = ?', [id, user.space_id]);
  C.json(res, 200, { ok: true });
}

// ---------------- categories ----------------
async function listCategories(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    'SELECT id, name_ar, name_en, kind, color, icon, archived, sort FROM fin_categories WHERE space_id = ? AND archived = 0 ORDER BY sort ASC',
    [user.space_id]
  );
  C.json(res, 200, { categories: rows });
}

async function createCategory(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const nameEn = C.clean(body.name_en, 40);
  const nameAr = C.clean(body.name_ar, 40) || nameEn;
  const kind = body.kind === 'income' ? 'income' : 'expense';
  if (!nameEn && !nameAr) return C.fail(res, 400, 'name_required');
  const color = /^#[0-9a-fA-F]{6}$/.test(String(body.color || '')) ? body.color : '#8C8F98';
  const { rows } = await C.db.q('SELECT COALESCE(MAX(sort), -1) AS m FROM fin_categories WHERE space_id = ?', [user.space_id]);
  const id = C.newId('ct');
  await C.db.q('INSERT INTO fin_categories (id, space_id, name_ar, name_en, kind, color, icon, archived, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [id, user.space_id, nameAr, nameEn || nameAr, kind, color, C.clean(body.icon, 20) || 'dots', 0, (rows[0].m || 0) + 1, C.nowIso()]);
  C.json(res, 201, { id });
}

async function updateCategory(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = req.params.id;
  const body = await C.readBody(req);
  const own = await C.db.q('SELECT id FROM fin_categories WHERE id = ? AND space_id = ?', [id, user.space_id]);
  if (!own.rows.length) return C.fail(res, 404, 'not_found');
  const sets = [];
  const args = [];
  if (body.name_en !== undefined) {
    const v = C.clean(body.name_en, 40);
    if (!v) return C.fail(res, 400, 'name_required');
    sets.push('name_en = ?'); args.push(v);
  }
  if (body.name_ar !== undefined) {
    const v = C.clean(body.name_ar, 40);
    if (!v) return C.fail(res, 400, 'name_required');
    sets.push('name_ar = ?'); args.push(v);
  }
  if (body.color !== undefined && /^#[0-9a-fA-F]{6}$/.test(String(body.color))) {
    sets.push('color = ?'); args.push(body.color);
  }
  if (!sets.length) return C.fail(res, 400, 'nothing_to_update');
  args.push(id, user.space_id);
  await C.db.q('UPDATE fin_categories SET ' + sets.join(', ') + ' WHERE id = ? AND space_id = ?', args);
  C.json(res, 200, { ok: true });
}

async function deleteCategory(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = req.params.id;
  const own = await C.db.q('SELECT id FROM fin_categories WHERE id = ? AND space_id = ?', [id, user.space_id]);
  if (!own.rows.length) return C.fail(res, 404, 'not_found');
  const used = await C.db.q('SELECT COUNT(*) AS n FROM fin_tx WHERE category_id = ? AND deleted = 0', [id]);
  await C.db.q('UPDATE fin_categories SET archived = 1 WHERE id = ? AND space_id = ?', [id, user.space_id]);
  C.json(res, 200, { ok: true, archived: true, used: used.rows[0].n });
}

module.exports = { signup, login, logout, me, updateMe, changePassword, listAccounts, createAccount, updateAccount, archiveAccount, listCategories, createCategory, updateCategory, deleteCategory, fmtMinor };
