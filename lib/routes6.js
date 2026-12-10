'use strict';
const crypto = require('node:crypto');
const C = require('./core');

// ---------- encryption for stored statement rows ----------
function key() {
  const k = process.env.FIN_ENC_KEY || '';
  return /^[0-9a-f]{64}$/i.test(k) ? Buffer.from(k, 'hex') : null;
}
function encrypt(obj) {
  const k = key();
  if (!k) return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: ct.toString('base64') });
}

// ---------- keyword categorisation (Rajhi statements are Arabic + English) ----------
const KEYWORDS = [
  ['راتب|salary|رواتب', 'Salary'],
  ['ايجار|إيجار|rent', 'Housing'],
  ['كهرباء|electric|المياه|مياه|water|غاز|gas', 'Bills & Utilities'],
  ['stc|موبايلي|زين|mobily|zain|اتصالات|fiber|انترنت|إنترنت', 'Telecom'],
  ['netflix|spotify|shahid|subscription|اشتراك|i cloud|icloud|google', 'Entertainment'],
  ['بقالة|سوق|market|hyper|panda|بنده|تموين|carrefour|كارفور', 'Food & Dining'],
  ['مطعم|كافيه|كوفي|restaurant|cafe|coffee|hunger|jahez|هنقر|جاهز|كودو', 'Food & Dining'],
  ['بنزين|وقود|fuel|petrol|aramco|محطة|sasco|نفط', 'Transport'],
  ['اوبر|uber|كريم|careem|bolt|تاكسي|taxi|مواصلات', 'Transport'],
  ['صيدلية|pharmacy|مستشفى|hospital|عيادة|clinic|طبيب|doctor|nahdi|النهدي', 'Health'],
  ['مدرسة|school|جامعة|university|دورة|course|تعليم|education|udemy', 'Education'],
  ['amazon|noon|نون|shein|تسوق|store|shop|جرير|jarir|extra', 'Shopping'],
  ['صدقة|تبرع|charity|donation', 'Charity'],
  ['تحويل|transfer|حوالة', 'Other'],
];

function suggestCategory(description, categories) {
  const d = String(description || '').toLowerCase();
  for (const [re, nameEn] of KEYWORDS) {
    if (new RegExp(re, 'i').test(d)) {
      const cat = categories.find((c) => c.name_en === nameEn);
      if (cat) return cat;
    }
  }
  return null;
}

function toMinor(v) {
  if (v === null || v === undefined || v === '') return 0;
  const n = C.parseAmount(String(v).replace(/[^\d.,-]/g, '').replace(/,/g, ''));
  return n === null ? null : n;
}

function rowHash(row) {
  return crypto.createHash('sha256')
    .update([row.date, row.amount, row.description, row.balance || ''].join('|'))
    .digest('hex').slice(0, 32);
}

async function loadCategories(spaceId) {
  const { rows } = await C.db.q('SELECT id, name_ar, name_en, kind FROM fin_categories WHERE space_id = ? AND archived = 0', [spaceId]);
  return rows;
}

async function loadRules(spaceId) {
  const { rows } = await C.db.q('SELECT keyword, category_id FROM fin_import_rules WHERE space_id = ?', [spaceId]);
  return rows;
}

function ruleMatch(description, rules) {
  const d = String(description || '').toLowerCase();
  let best = null;
  rules.forEach((r) => {
    const k = String(r.keyword || '').toLowerCase();
    if (k && d.includes(k) && (!best || k.length > best.keyword.length)) best = r;
  });
  return best ? best.category_id : null;
}

// ---------- preview: validate, dedupe, check the running balance ----------
async function preview(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const raw = Array.isArray(body.rows) ? body.rows.slice(0, 2000) : [];
  if (!raw.length) return C.fail(res, 400, 'no_rows');
  const cats = await loadCategories(user.space_id);
  const rules = await loadRules(user.space_id);

  // normalise first so the balance chain can be checked
  const rows = raw.map((r, i) => {
    const amount = toMinor(r.amount);
    const balance = r.balance === undefined || r.balance === null || r.balance === '' ? null : toMinor(r.balance);
    return {
      i,
      date: C.validDate(String(r.date || '')) || null,
      description: C.clean(r.description, 200),
      amount,
      balance,
      hash: '',
      kind: null,
      duplicate: false,
      balance_ok: null,
      category_id: null,
      note: '',
    };
  });

  const withBalance = rows.filter((r) => r.balance !== null && r.amount !== null);
  for (let k = 1; k < withBalance.length; k++) {
    const prev = withBalance[k - 1];
    const cur = withBalance[k];
    const delta = cur.balance - prev.balance;
    if (delta === cur.amount) cur.kind = 'credit';
    else if (delta === -cur.amount) cur.kind = 'debit';
    else { cur.kind = delta >= 0 ? 'credit' : 'debit'; cur.balance_ok = false; cur.note = 'balance_chain'; }
    if (cur.balance_ok === null) cur.balance_ok = true;
  }
  if (withBalance.length) withBalance[0].balance_ok = withBalance[0].balance_ok === false ? false : true;
  rows.forEach((r) => {
    if (!r.kind) {
      r.kind = /راتب|salary|دائن|credit|ايداع|إيداع|deposit/i.test(r.description) ? 'credit' : 'debit';
      if (r.balance === null) r.note = 'no_balance';
    }
    if (!r.date) r.note = r.note || 'bad_date';
    if (r.amount === null || r.amount === 0) r.note = r.note || 'bad_amount';
    r.hash = rowHash({ date: r.date, amount: r.amount, description: r.description, balance: r.balance });
  });

  // duplicates: same row hash already imported in this space
  const hashes = rows.map((r) => 'imp:' + r.hash);
  const existing = new Set();
  if (hashes.length) {
    const marks = hashes.map(() => '?').join(',');
    const { rows: found } = await C.db.q(
      `SELECT idem FROM fin_journal_entries WHERE space_id = ? AND idem IN (${marks})`,
      [user.space_id, ...hashes]
    );
    found.forEach((f) => existing.add(f.idem));
  }
  rows.forEach((r) => { r.duplicate = existing.has('imp:' + r.hash); });

  // categorise
  rows.forEach((r) => {
    const byRule = ruleMatch(r.description, rules);
    if (byRule) r.category_id = byRule;
    else {
      const c = suggestCategory(r.description, cats.filter((c) => c.kind === (r.kind === 'credit' ? 'income' : 'expense')));
      if (c) r.category_id = c.id;
    }
  });

  const fingerprint = crypto.createHash('sha256')
    .update(rows.map((r) => r.hash).join(',')).digest('hex').slice(0, 32);
  const { rows: prevStatement } = await C.db.q('SELECT id, created_at FROM fin_statements WHERE space_id = ? AND fingerprint = ?', [user.space_id, fingerprint]);

  const totalDebit = rows.filter((r) => r.kind === 'debit').reduce((s, r) => s + (r.amount || 0), 0);
  const totalCredit = rows.filter((r) => r.kind === 'credit').reduce((s, r) => s + (r.amount || 0), 0);
  C.json(res, 200, {
    fingerprint,
    rows: rows.map((r) => ({
      i: r.i, date: r.date, description: r.description, amount: r.amount, balance: r.balance,
      kind: r.kind, duplicate: r.duplicate, balance_ok: r.balance_ok, note: r.note,
      category_id: r.category_id, hash: r.hash,
    })),
    counts: {
      rows: rows.length,
      duplicates: rows.filter((r) => r.duplicate).length,
      needs_review: rows.filter((r) => r.balance_ok === false || !r.date || r.amount === null || r.amount === 0).length,
    },
    totals: { debit: totalDebit, credit: totalCredit, net: totalCredit - totalDebit },
    already_imported: prevStatement.length > 0,
    account_balance: (await C.db.q(
      `SELECT COALESCE(SUM(l.debit - l.credit), 0) AS total FROM fin_journal_lines l
         JOIN fin_journal_entries e ON e.id = l.entry_id
        WHERE l.account_id = ? AND e.status = 'posted'`, [String(body.account_id || '')]
    )).rows[0].total,
  });
}

// ---------- commit: post the reviewed rows ----------
async function commit(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const accountId = String(body.account_id || '');
  const items = Array.isArray(body.items) ? body.items.slice(0, 2000) : [];
  if (!items.length) return C.fail(res, 400, 'no_rows');
  const { rows: acc } = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND system = 0 AND archived = 0', [accountId, user.space_id]);
  if (!acc.length) return C.fail(res, 400, 'account_invalid');
  const cats = await loadCategories(user.space_id);
  const validCats = new Set(cats.map((c) => c.id));

  const posted = [];
  const skipped = [];
  for (const it of items) {
    const amount = typeof it.amount === 'number' ? Math.round(it.amount) : toMinor(it.amount);
    const date = C.validDate(String(it.date || ''));
    const description = C.clean(it.description, 200) || 'حركة مستوردة';
    const kind = it.kind === 'credit' ? 'income' : 'expense';
    if (!date || !amount || amount <= 0) { skipped.push({ hash: it.hash, reason: 'invalid' }); continue; }
    const hash = String(it.hash || rowHash({ date, amount, description, balance: it.balance })).slice(0, 32);
    const idem = 'imp:' + hash;
    const categoryId = validCats.has(String(it.category_id || '')) ? String(it.category_id) : null;
    try {
      const out = await C.postEntry({
        spaceId: user.space_id,
        type: kind,
        entryDate: date,
        description,
        categoryId,
        note: 'استيراد كشف',
        idem,
        currency: 'SAR',
        createdBy: user.id,
        lines: kind === 'income'
          ? [{ account_id: accountId, debit: amount }, { account_id: await C.equityAccount(user.space_id), credit: amount }]
          : [{ account_id: await C.equityAccount(user.space_id), debit: amount }, { account_id: accountId, credit: amount }],
      });
      posted.push({ id: out.id, hash });
      // learn this description → category for the next import
      if (categoryId && description) {
        const kw = description.slice(0, 40);
        await C.db.q('INSERT INTO fin_import_rules (space_id, keyword, category_id, created_at) VALUES (?,?,?,?) ON CONFLICT (space_id, keyword) DO UPDATE SET category_id = ?',
          [user.space_id, kw, categoryId, C.nowIso(), categoryId]);
      }
    } catch (err) {
      if (/UNIQUE|unique/i.test(String(err.message))) { skipped.push({ hash, reason: 'duplicate' }); continue; }
      throw err;
    }
  }

  if (!posted.length) return C.json(res, 201, { statement_id: null, imported: 0, skipped, encrypted: false });
  const payload = encrypt({ rows: items, account_id: accountId, imported_at: C.nowIso() });
  const statementId = C.newId('st');
  await C.db.q(
    'INSERT INTO fin_statements (id, space_id, account_id, fingerprint, row_count, imported_count, total_debit, total_credit, payload_enc, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [statementId, user.space_id, accountId, String(body.fingerprint || '').slice(0, 64), items.length, posted.length,
      items.filter((i) => i.kind !== 'credit').reduce((s, i) => s + (toMinor(i.amount) || 0), 0),
      items.filter((i) => i.kind === 'credit').reduce((s, i) => s + (toMinor(i.amount) || 0), 0),
      payload, user.id, C.nowIso()]
  );
  C.json(res, 201, { statement_id: statementId, imported: posted.length, skipped, encrypted: !!payload });
}

async function history(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT id, account_id, fingerprint, row_count, imported_count, total_debit, total_credit, created_at
       FROM fin_statements WHERE space_id = ? ORDER BY created_at DESC LIMIT 20`, [user.space_id]
  );
  C.json(res, 200, { statements: rows });
}

module.exports = { preview, commit, history, suggestCategory };
