'use strict';
const C = require('./core');

const TYPES = ['income', 'expense', 'transfer'];

async function loadLines(entryIds) {
  if (!entryIds.length) return {};
  const marks = entryIds.map(() => '?').join(',');
  const { rows } = await C.db.q(
    `SELECT l.entry_id, l.account_id, l.debit, l.credit, a.name AS account_name, a.system
       FROM fin_journal_lines l JOIN fin_accounts a ON a.id = l.account_id
      WHERE l.entry_id IN (${marks})`,
    entryIds
  );
  const map = {};
  rows.forEach((r) => { (map[r.entry_id] = map[r.entry_id] || []).push(r); });
  return map;
}

function shape(entry, lines) {
  const real = (lines || []).filter((l) => !l.system);
  const isReversal = !!entry.reverses_id;
  const signed = (entry.type === 'expense' ? -entry.total : entry.total) * (isReversal ? -1 : 1);
  let account = '';
  let counter = '';
  if (entry.type === 'transfer') {
    const debit = real.find((l) => l.debit > 0);
    const credit = real.find((l) => l.credit > 0);
    account = debit ? debit.account_name : '';
    counter = credit ? credit.account_name : '';
    if (isReversal) { const t2 = account; account = counter; counter = t2; }
  } else {
    account = real.length ? real[0].account_name : '';
  }
  return {
    id: entry.id,
    type: entry.type,
    entry_date: entry.entry_date,
    description: entry.description,
    note: entry.note,
    total: entry.total,
    signed,
    is_reversal: isReversal,
    status: entry.status,
    reverses_id: entry.reverses_id,
    reversed_by_id: entry.reversed_by_id,
    created_at: entry.created_at,
    category_id: entry.category_id,
    category: entry.category_id ? { name_ar: entry.name_ar, name_en: entry.name_en, color: entry.color } : null,
    account,
    counter_account: counter,
    lines: (lines || []).map((l) => ({ account_id: l.account_id, account_name: l.account_name, system: l.system, debit: l.debit, credit: l.credit })),
  };
}

async function createEntry(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const type = String(body.type || '');
  if (!TYPES.includes(type)) return C.fail(res, 400, 'type_invalid');
  const entryDate = C.validDate(body.entry_date) || C.today();
  const description = C.clean(body.description, 200);
  const note = C.clean(body.note, 400);
  const amount = C.parseAmount(body.amount);
  if (amount === null || amount <= 0) return C.fail(res, 400, 'amount_invalid');
  if (amount > 1e11) return C.fail(res, 400, 'amount_too_large');
  const idem = C.clean(req.headers['idempotency-key'] || body.idem || '', 120) || null;

  if (idem) {
    const dup = await C.db.q("SELECT id FROM fin_journal_entries WHERE space_id = ? AND idem = ? AND status = 'posted'", [user.space_id, idem]);
    if (dup.rows.length) return C.json(res, 200, { id: dup.rows[0].id, duplicate: true });
  }

  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE space_id = ? AND archived = 0 AND system = 0', [user.space_id]);
  const valid = new Set(acc.rows.map((r) => r.id));
  const equity = await C.equityAccount(user.space_id);
  if (!equity) return C.fail(res, 500, 'space_incomplete');

  let categoryId = null;
  if (type !== 'transfer' && body.category_id) {
    const cat = await C.db.q('SELECT id, kind FROM fin_categories WHERE id = ? AND space_id = ?', [String(body.category_id), user.space_id]);
    if (!cat.rows.length) return C.fail(res, 400, 'category_invalid');
    if (cat.rows[0].kind !== type) return C.fail(res, 400, 'category_kind_mismatch');
    categoryId = cat.rows[0].id;
  }

  let lines;
  if (type === 'transfer') {
    const from = String(body.from_account_id || '');
    const to = String(body.to_account_id || '');
    if (!valid.has(from) || !valid.has(to)) return C.fail(res, 400, 'account_invalid');
    if (from === to) return C.fail(res, 400, 'same_account');
    lines = [{ account_id: to, debit: amount }, { account_id: from, credit: amount }];
  } else if (type === 'income') {
    const accountId = String(body.account_id || '');
    if (!valid.has(accountId)) return C.fail(res, 400, 'account_invalid');
    lines = [{ account_id: accountId, debit: amount }, { account_id: equity, credit: amount }];
  } else {
    const accountId = String(body.account_id || '');
    if (!valid.has(accountId)) return C.fail(res, 400, 'account_invalid');
    lines = [{ account_id: equity, debit: amount }, { account_id: accountId, credit: amount }];
  }

  try {
    const out = await C.postEntry({
      spaceId: user.space_id, type, entryDate, description, categoryId, note,
      idem, lines, currency: 'SAR', createdBy: user.id,
    });
    C.json(res, 201, { id: out.id, total: out.total });
  } catch (err) {
    if (/UNIQUE|unique/i.test(String(err.message))) {
      const dup = await C.db.q('SELECT id FROM fin_journal_entries WHERE space_id = ? AND idem = ?', [user.space_id, idem]);
      if (dup.rows.length) return C.json(res, 200, { id: dup.rows[0].id, duplicate: true });
    }
    if (err.message === 'unbalanced' || err.message === 'bad_line') return C.fail(res, 400, 'unbalanced');
    throw err;
  }
}

async function listEntries(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const p = u.searchParams;
  const where = ["e.space_id = ?", "e.status = 'posted'"];
  const args = [user.space_id];
  const from = C.validDate(p.get('from'));
  const to = C.validDate(p.get('to'));
  if (from) { where.push('e.entry_date >= ?'); args.push(from); }
  if (to) { where.push('e.entry_date <= ?'); args.push(to); }
  const type = p.get('type');
  if (type && [...TYPES, 'opening'].includes(type)) { where.push('e.type = ?'); args.push(type); }
  if (p.get('category_id')) { where.push('e.category_id = ?'); args.push(p.get('category_id')); }
  if (p.get('account_id')) {
    where.push('EXISTS (SELECT 1 FROM fin_journal_lines l WHERE l.entry_id = e.id AND l.account_id = ?)');
    args.push(p.get('account_id'));
  }
  const q = C.clean(p.get('q'), 80);
  if (q) { where.push('(e.description LIKE ? OR e.note LIKE ?)'); args.push('%' + q + '%', '%' + q + '%'); }
  const limit = Math.min(Math.max(Number(p.get('limit')) || 50, 1), 200);
  const offset = Math.max(Number(p.get('offset')) || 0, 0);
  const clause = where.join(' AND ');
  const { rows } = await C.db.q(
    `SELECT e.*, c.name_ar, c.name_en, c.color
       FROM fin_journal_entries e LEFT JOIN fin_categories c ON c.id = e.category_id
      WHERE ${clause}
      ORDER BY e.entry_date DESC, e.created_at DESC
      LIMIT ? OFFSET ?`,
    args.concat([limit, offset])
  );
  const total = await C.db.q(`SELECT COUNT(*) AS n FROM fin_journal_entries e WHERE ${clause}`, args);
  const lines = await loadLines(rows.map((r) => r.id));
  C.json(res, 200, { entries: rows.map((r) => shape(r, lines[r.id])), total: total.rows[0].n, limit, offset });
}

async function reverseEntry(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const id = req.params.id;
  const body = await C.readBody(req);
  const idem = C.clean(req.headers['idempotency-key'] || body.idem || '', 120) || null;
  const orig = await C.db.q("SELECT * FROM fin_journal_entries WHERE id = ? AND space_id = ? AND status = 'posted'", [id, user.space_id]);
  const e = orig.rows[0];
  if (!e) return C.fail(res, 404, 'not_found');
  if (e.reversed_by_id) return C.fail(res, 409, 'already_reversed');
  if (e.reverses_id) return C.fail(res, 409, 'cannot_reverse_a_reversal');
  if (idem) {
    const dup = await C.db.q('SELECT id FROM fin_journal_entries WHERE space_id = ? AND idem = ?', [user.space_id, idem]);
    if (dup.rows.length) return C.json(res, 200, { id: dup.rows[0].id, duplicate: true });
  }
  const origLines = await C.db.q('SELECT account_id, debit, credit FROM fin_journal_lines WHERE entry_id = ?', [id]);
  const lines = origLines.rows.map((l) => ({ account_id: l.account_id, credit: l.debit, debit: l.credit }));
  const out = await C.postEntry({
    spaceId: user.space_id, type: e.type, entryDate: C.validDate(body.entry_date) || C.today(),
    description: 'عكس قيد: ' + (e.description || e.type),
    categoryId: e.category_id, note: C.clean(body.note, 400), idem, lines,
    currency: e.currency, createdBy: user.id, reversesId: id,
  });
  await C.db.q('UPDATE fin_journal_entries SET reversed_by_id = ? WHERE id = ? AND space_id = ?', [out.id, id, user.space_id]);
  C.json(res, 201, { id: out.id, reversed: id });
}

async function summary(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const month = /^\d{4}-\d{2}$/.test(u.searchParams.get('month') || '') ? u.searchParams.get('month') : C.today().slice(0, 7);
  const bal = await C.db.q(
    `SELECT COALESCE(SUM(l.debit - l.credit), 0) AS total
       FROM fin_journal_lines l
       JOIN fin_journal_entries e ON e.id = l.entry_id
       JOIN fin_accounts a ON a.id = l.account_id
      WHERE e.space_id = ? AND e.status = 'posted' AND a.system = 0 AND a.archived = 0`,
    [user.space_id]
  );
  const mt = await C.db.q(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END), 0) AS expense,
       COUNT(*) AS count
     FROM fin_journal_entries
     WHERE space_id = ? AND status = 'posted' AND entry_date BETWEEN ? AND ?`,
    [user.space_id, month + '-01', month + '-31']
  );
  const row = mt.rows[0] || { income: 0, expense: 0, count: 0 };
  C.json(res, 200, {
    month,
    total_balance: bal.rows[0].total || 0,
    income: row.income || 0,
    expense: row.expense || 0,
    net: (row.income || 0) - (row.expense || 0),
    entry_count: row.count || 0,
  });
}

async function reportMonthly(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const months = Math.min(Math.max(Number(u.searchParams.get('months')) || 12, 1), 36);
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - (months - 1));
  const from = d.toISOString().slice(0, 10);
  const { rows } = await C.db.q(
    `SELECT substr(entry_date, 1, 7) AS month,
            SUM(CASE WHEN type = 'income' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END) AS income,
            SUM(CASE WHEN type = 'expense' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END) AS expense,
            COUNT(*) AS count
       FROM fin_journal_entries
      WHERE space_id = ? AND status = 'posted' AND type IN ('income','expense') AND entry_date >= ?
      GROUP BY month ORDER BY month ASC`,
    [user.space_id, from]
  );
  const map = {};
  rows.forEach((r) => { map[r.month] = r; });
  const out = [];
  const cur = new Date(from + 'T00:00:00Z');
  for (let i = 0; i < months; i++) {
    const key = cur.toISOString().slice(0, 7);
    const r = map[key];
    out.push({
      month: key,
      income: r ? r.income || 0 : 0,
      expense: r ? r.expense || 0 : 0,
      net: r ? (r.income || 0) - (r.expense || 0) : 0,
      count: r ? r.count || 0 : 0,
    });
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }
  C.json(res, 200, { months: out });
}

async function reportCategories(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const kind = u.searchParams.get('kind') === 'income' ? 'income' : 'expense';
  const from = C.validDate(u.searchParams.get('from')) || C.today().slice(0, 7) + '-01';
  const to = C.validDate(u.searchParams.get('to')) || C.today();
  const { rows } = await C.db.q(
    `SELECT COALESCE(c.id, 'none') AS category_id, c.name_ar, c.name_en, c.color,
            SUM(e.total * (CASE WHEN e.reverses_id IS NULL THEN 1 ELSE -1 END)) AS total, COUNT(*) AS count
       FROM fin_journal_entries e
       LEFT JOIN fin_categories c ON c.id = e.category_id
      WHERE e.space_id = ? AND e.status = 'posted' AND e.type = ? AND e.entry_date BETWEEN ? AND ?
      GROUP BY category_id ORDER BY total DESC`,
    [user.space_id, kind, from, to]
  );
  const total = rows.reduce((s, r) => s + (r.total || 0), 0);
  C.json(res, 200, {
    kind, from, to, total,
    categories: rows.map((r) => ({
      category_id: r.category_id,
      name_ar: r.name_ar || 'بدون تصنيف',
      name_en: r.name_en || 'Uncategorized',
      color: r.color || '#8C8F98',
      total: r.total || 0,
      count: r.count,
      share: total ? Math.round(((r.total || 0) / total) * 1000) / 10 : 0,
    })),
  });
}

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

async function exportCsv(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const p = u.searchParams;
  const where = ["e.space_id = ?", "e.status = 'posted'"];
  const args = [user.space_id];
  const from = C.validDate(p.get('from'));
  const to = C.validDate(p.get('to'));
  if (from) { where.push('e.entry_date >= ?'); args.push(from); }
  if (to) { where.push('e.entry_date <= ?'); args.push(to); }
  const { rows } = await C.db.q(
    `SELECT e.id, e.type, e.entry_date, e.description, e.note, e.reverses_id, e.reversed_by_id,
            c.name_ar, c.name_en
       FROM fin_journal_entries e LEFT JOIN fin_categories c ON c.id = e.category_id
      WHERE ${where.join(' AND ')} ORDER BY e.entry_date ASC, e.created_at ASC`,
    args
  );
  const lines = await loadLines(rows.map((r) => r.id));
  const header = ['date', 'type', 'description', 'category_ar', 'category_en', 'account', 'counter_account', 'amount', 'note', 'reversal_of'];
  const out = [header.join(',')];
  rows.forEach((r) => {
    const s = shape(r, lines[r.id]);
    out.push([r.entry_date, r.type, r.description || '', r.name_ar || '', r.name_en || '',
      s.account, s.counter_account, (s.signed / 100).toFixed(2), r.note || '', r.reverses_id || ''].map(csvCell).join(','));
  });
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="finance-export-' + C.today() + '.csv"',
    'Cache-Control': 'no-store',
  });
  res.end('\ufeff' + out.join('\r\n'));
}

module.exports = { createEntry, listEntries, reverseEntry, summary, reportMonthly, reportCategories, exportCsv };
