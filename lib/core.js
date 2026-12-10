'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { createDb } = require('./db');
const { DDL, DEFAULT_CATEGORIES, ACCOUNT_TYPES, CURRENCY_DECIMALS } = require('./schema');
const { parseAmount } = require('./money');
const { hashPassword, verifyPassword, newToken, hashToken, newId } = require('./auth');

const PORT = Number(process.env.PORT || 10000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const SESSION_DAYS = 30;
const COOKIE = 'fin_sid';

const db = createDb({
  url: process.env.TURSO_DATABASE_URL,
  token: process.env.TURSO_AUTH_TOKEN,
  localPath: process.env.DB_PATH || path.join(__dirname, 'data', 'fin.db'),
});

// ---------- helpers ----------
const nowIso = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

function json(res, code, obj, extraHeaders) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  }, extraHeaders || {}));
  res.end(body);
}

function fail(res, code, message, extra) {
  json(res, code, Object.assign({ error: message }, extra || {}));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 512 * 1024) {
        reject(new Error('body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('invalid json'));
      }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function setSessionCookie(res, token) {
  const maxAge = SESSION_DAYS * 24 * 3600;
  const secure = process.env.NODE_ENV === 'production' || process.env.RENDER ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    COOKIE + '=' + token + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' + maxAge + secure);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', COOKIE + '=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
}

// simple in-memory rate limit (per process)
const buckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now - b.start > windowMs) {
    b = { start: now, count: 0 };
    buckets.set(key, b);
  }
  b.count += 1;
  return b.count <= limit;
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function isEmail(s) {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length <= 200;
}

function clean(s, max) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 200);
}

function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10) === s ? s : null;
}

// ---------- auth context ----------
async function currentUser(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const th = hashToken(token);
  const { rows } = await db.q(
    'SELECT s.token_hash, s.expires_at, u.id, u.email, u.name, u.lang, u.currency, s.space_id FROM fin_sessions s JOIN fin_users u ON u.id = s.user_id WHERE s.token_hash = ?',
    [th]
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await db.q('DELETE FROM fin_sessions WHERE token_hash = ?', [th]);
    return null;
  }
  return row;
}

async function spaceFor(user) {
  if (user.space_id) return user.space_id;
  const { rows } = await db.q(
    "SELECT space_id FROM fin_members WHERE user_id = ? ORDER BY CASE role WHEN 'owner' THEN 0 ELSE 1 END, created_at ASC LIMIT 1",
    [user.id]
  );
  return rows[0] ? rows[0].space_id : null;
}

async function requireUser(req, res) {
  const user = await currentUser(req);
  if (!user) {
    fail(res, 401, 'unauthorized');
    return null;
  }
  const space = await spaceFor(user);
  if (!space) {
    fail(res, 401, 'unauthorized');
    return null;
  }
  user.space_id = space;
  return user;
}

// ---------- bootstrap ----------
async function initDb() {
  for (const stmt of DDL) {
    await db.q(stmt);
  }
}

async function seedSpace(userId, spaceName) {
  const spaceId = newId('sp');
  const t = nowIso();
  await db.q('INSERT INTO fin_spaces (id, name, kind, owner_user_id, created_at) VALUES (?,?,?,?,?)',
    [spaceId, spaceName, 'personal', userId, t]);
  await db.q('INSERT INTO fin_members (space_id, user_id, role, created_at) VALUES (?,?,?,?)',
    [spaceId, userId, 'owner', t]);
  // system equity account (the other side of every income/expense/opening entry)
  await db.q('INSERT INTO fin_accounts (id, space_id, name, type, system, archived, sort, created_at) VALUES (?,?,?,?,?,?,?,?)',
    [newId('ac'), spaceId, 'Equity', 'equity', 1, 0, 999, t]);
  // one personal wallet
  await db.q('INSERT INTO fin_accounts (id, space_id, name, type, system, archived, sort, created_at) VALUES (?,?,?,?,?,?,?,?)',
    [newId('ac'), spaceId, 'المحفظة الشخصية', 'cash', 0, 0, 0, t]);
  let i = 0;
  for (const [ar, en, kind, color, icon] of DEFAULT_CATEGORIES) {
    await db.q('INSERT INTO fin_categories (id, space_id, name_ar, name_en, kind, color, icon, archived, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [newId('ct'), spaceId, ar, en, kind, color, icon, 0, i++, t]);
  }
  return spaceId;
}

async function equityAccount(spaceId) {
  const { rows } = await db.q("SELECT id FROM fin_accounts WHERE space_id = ? AND system = 1 AND type = 'equity' LIMIT 1", [spaceId]);
  return rows[0] ? rows[0].id : null;
}

function currencyDecimals(code) {
  return CURRENCY_DECIMALS[String(code || 'SAR').toUpperCase()] !== undefined
    ? CURRENCY_DECIMALS[String(code || 'SAR').toUpperCase()]
    : 2;
}

// Posts one balanced double-entry record: draft -> lines -> verify against the ledger -> posted.
// A draft or void entry is never counted in balances, so an unbalanced entry can never move money.
async function postEntry(opts) {
  const { spaceId, type, entryDate, description, categoryId, note, idem, lines, currency, createdBy, reversesId } = opts;
  if (!Array.isArray(lines) || lines.length < 2) throw new Error('unbalanced');
  let debit = 0;
  let credit = 0;
  for (const l of lines) {
    const d = Number(l.debit || 0);
    const c = Number(l.credit || 0);
    if (!Number.isInteger(d) || !Number.isInteger(c) || d < 0 || c < 0) throw new Error('bad_line');
    if ((d > 0) === (c > 0)) throw new Error('bad_line');
    debit += d;
    credit += c;
  }
  if (debit !== credit || debit <= 0) throw new Error('unbalanced');

  const id = newId('je');
  const t = nowIso();
  await db.q(
    'INSERT INTO fin_journal_entries (id, space_id, type, entry_date, description, category_id, note, total, currency, status, reverses_id, reversed_by_id, idem, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    [id, spaceId, type, entryDate, description, categoryId || null, note || '', debit, currency || 'SAR', 'draft', reversesId || null, null, idem || null, createdBy || null, t]
  );
  for (const l of lines) {
    await db.q('INSERT INTO fin_journal_lines (id, entry_id, space_id, account_id, debit, credit, memo) VALUES (?,?,?,?,?,?,?)',
      [newId('jl'), id, spaceId, l.account_id, Number(l.debit || 0), Number(l.credit || 0), l.memo || '']);
  }
  const chk = await db.q('SELECT COALESCE(SUM(debit),0) AS d, COALESCE(SUM(credit),0) AS c FROM fin_journal_lines WHERE entry_id = ?', [id]);
  const d = Number(chk.rows[0].d);
  const c = Number(chk.rows[0].c);
  if (d !== c || d !== debit) {
    await db.q("UPDATE fin_journal_entries SET status = 'void' WHERE id = ?", [id]);
    throw new Error('unbalanced');
  }
  await db.q("UPDATE fin_journal_entries SET status = 'posted' WHERE id = ? AND status = 'draft'", [id]);
  return { id, total: debit };
}

module.exports = { db, equityAccount, currencyDecimals, postEntry, json, fail, readBody, currentUser, requireUser, spaceFor, initDb, seedSpace, setSessionCookie, clearSessionCookie, rateLimit, clientIp, isEmail, clean, validDate, nowIso, today, newToken, hashToken, newId, hashPassword, verifyPassword, parseAmount, ACCOUNT_TYPES };
