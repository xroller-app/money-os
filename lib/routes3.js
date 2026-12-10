'use strict';
const C = require('./core');

const CYCLES = { weekly: 7, monthly: 30, quarterly: 91, yearly: 365 };

function addDays(iso, days) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function addMonths(iso, months) {
  const d = new Date(iso + 'T00:00:00Z');
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}
function advance(iso, cycle, times) {
  if (cycle === 'weekly') return addDays(iso, 7 * (times || 1));
  if (cycle === 'yearly') return addMonths(iso, 12 * (times || 1));
  if (cycle === 'quarterly') return addMonths(iso, 3 * (times || 1));
  return addMonths(iso, times || 1);
}
function monthBounds(month) {
  const m = /^\d{4}-\d{2}$/.test(month || '') ? month : C.today().slice(0, 7);
  const [y, mo] = m.split('-').map(Number);
  const start = m + '-01';
  const end = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
  return { month: m, start, end };
}
const idem = (req, body) => C.clean(req.headers['idempotency-key'] || (body && body.idem) || '', 120) || null;

/* ---------------- budgets ---------------- */
async function listBudgets(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const { month, start, end } = monthBounds(u.searchParams.get('month'));
  const { rows } = await C.db.q(
    `SELECT b.id, b.category_id, b.amount, c.name_ar, c.name_en, c.color,
            COALESCE((SELECT SUM(e.total * (CASE WHEN e.reverses_id IS NULL THEN 1 ELSE -1 END))
                        FROM fin_journal_entries e
                       WHERE e.space_id = b.space_id AND e.status = 'posted' AND e.type = 'expense'
                         AND e.category_id = b.category_id AND e.entry_date BETWEEN ? AND ?), 0) AS spent
       FROM fin_budgets b JOIN fin_categories c ON c.id = b.category_id
      WHERE b.space_id = ? AND b.archived = 0
      ORDER BY b.created_at ASC`,
    [start, end, user.space_id]
  );
  C.json(res, 200, { month, budgets: rows.map((r) => Object.assign({}, r, { pct: r.amount ? Math.round((r.spent / r.amount) * 100) : 0 })) });
}

async function saveBudget(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const amount = C.parseAmount(body.amount);
  if (amount === null || amount <= 0) return C.fail(res, 400, 'amount_invalid');
  const cat = await C.db.q("SELECT id, kind FROM fin_categories WHERE id = ? AND space_id = ? AND archived = 0", [String(body.category_id || ''), user.space_id]);
  if (!cat.rows.length) return C.fail(res, 400, 'category_invalid');
  if (cat.rows[0].kind !== 'expense') return C.fail(res, 400, 'category_kind_mismatch');
  const existing = await C.db.q('SELECT id FROM fin_budgets WHERE space_id = ? AND category_id = ?', [user.space_id, cat.rows[0].id]);
  if (existing.rows.length) {
    await C.db.q('UPDATE fin_budgets SET amount = ?, archived = 0 WHERE id = ? AND space_id = ?', [amount, existing.rows[0].id, user.space_id]);
    return C.json(res, 200, { id: existing.rows[0].id, updated: true });
  }
  const id = C.newId('bg');
  await C.db.q('INSERT INTO fin_budgets (id, space_id, category_id, amount, idem, archived, created_at) VALUES (?,?,?,?,?,?,?)',
    [id, user.space_id, cat.rows[0].id, amount, idem(req, body), 0, C.nowIso()]);
  C.json(res, 201, { id });
}

async function deleteBudget(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  await C.db.q('UPDATE fin_budgets SET archived = 1 WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  C.json(res, 200, { ok: true });
}

/* ---------------- debts ---------------- */
async function listDebts(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    'SELECT id, direction, party, total, note, start_date, account_id, status, created_at FROM fin_debts WHERE space_id = ? ORDER BY status ASC, created_at DESC',
    [user.space_id]
  );
  const inst = await C.db.q(
    'SELECT id, debt_id, seq, amount, due_date, paid_entry_id, paid_at FROM fin_installments WHERE space_id = ? ORDER BY seq ASC',
    [user.space_id]
  );
  const byDebt = {};
  inst.rows.forEach((i) => { (byDebt[i.debt_id] = byDebt[i.debt_id] || []).push(i); });
  C.json(res, 200, {
    debts: rows.map((d) => {
      const list = byDebt[d.id] || [];
      const paid = list.filter((i) => i.paid_entry_id);
      const remaining = list.filter((i) => !i.paid_entry_id).reduce((s, i) => s + i.amount, 0);
      const next = list.find((i) => !i.paid_entry_id);
      return Object.assign({}, d, {
        installments: list, paid_count: paid.length, remaining,
        next_due: next ? next.due_date : null, next_amount: next ? next.amount : 0,
      });
    }),
  });
}

async function createDebt(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const direction = body.direction === 'owed' ? 'owed' : 'owe';
  const party = C.clean(body.party, 80);
  if (!party) return C.fail(res, 400, 'party_required');
  const total = C.parseAmount(body.total);
  if (total === null || total <= 0) return C.fail(res, 400, 'amount_invalid');
  const count = Math.min(Math.max(Number(body.installments) || 1, 1), 120);
  const startDate = C.validDate(body.start_date) || C.today();
  const accountId = String(body.account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [accountId, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  const key = idem(req, body);
  if (key) {
    const dup = await C.db.q('SELECT id FROM fin_debts WHERE space_id = ? AND idem = ?', [user.space_id, key]);
    if (dup.rows.length) return C.json(res, 200, { id: dup.rows[0].id, duplicate: true });
  }
  const debtId = C.newId('db');
  const t = C.nowIso();
  await C.db.q('INSERT INTO fin_debts (id, space_id, direction, party, total, note, start_date, account_id, status, idem, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [debtId, user.space_id, direction, party, total, C.clean(body.note, 300), startDate, accountId, 'open', key, t]);
  const base = Math.floor(total / count);
  let remainder = total - base * count;
  for (let i = 1; i <= count; i++) {
    const amount = base + (i === count ? remainder : 0);
    await C.db.q('INSERT INTO fin_installments (id, space_id, debt_id, seq, amount, due_date) VALUES (?,?,?,?,?,?)',
      [C.newId('in'), user.space_id, debtId, i, amount, addMonths(startDate, i - 1)]);
  }
  C.json(res, 201, { id: debtId, installments: count });
}

async function payInstallment(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const debtId = req.params.id;
  const debt = await C.db.q('SELECT * FROM fin_debts WHERE id = ? AND space_id = ?', [debtId, user.space_id]);
  const d = debt.rows[0];
  if (!d) return C.fail(res, 404, 'not_found');
  if (d.status === 'closed') return C.fail(res, 409, 'debt_closed');
  const inst = await C.db.q(
    "SELECT * FROM fin_installments WHERE space_id = ? AND debt_id = ? AND paid_entry_id IS NULL ORDER BY seq ASC LIMIT 1",
    [user.space_id, debtId]
  );
  const i = inst.rows[0];
  if (!i) return C.fail(res, 409, 'nothing_due');
  const accountId = String(body.account_id || d.account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [accountId, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  const equity = await C.equityAccount(user.space_id);
  const type = d.direction === 'owe' ? 'expense' : 'income';
  const lines = type === 'expense'
    ? [{ account_id: equity, debit: i.amount }, { account_id: accountId, credit: i.amount }]
    : [{ account_id: accountId, debit: i.amount }, { account_id: equity, credit: i.amount }];
  const key = idem(req, body);
  const out = await C.postEntry({
    spaceId: user.space_id, type, entryDate: C.validDate(body.entry_date) || C.today(),
    description: (d.direction === 'owe' ? 'سداد قسط ' : 'تحصيل قسط ') + i.seq + ' - ' + d.party,
    categoryId: null, note: '', idem: key, lines, currency: 'SAR', createdBy: user.id,
  });
  await C.db.q('UPDATE fin_installments SET paid_entry_id = ?, paid_at = ? WHERE id = ?', [out.id, C.nowIso(), i.id]);
  const left = await C.db.q('SELECT COUNT(*) AS n FROM fin_installments WHERE space_id = ? AND debt_id = ? AND paid_entry_id IS NULL', [user.space_id, debtId]);
  if (!left.rows[0].n) await C.db.q("UPDATE fin_debts SET status = 'closed' WHERE id = ? AND space_id = ?", [debtId, user.space_id]);
  C.json(res, 201, { entry_id: out.id, paid_installment: i.id, remaining: left.rows[0].n });
}

async function deleteDebt(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const debt = await C.db.q('SELECT id FROM fin_debts WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  if (!debt.rows.length) return C.fail(res, 404, 'not_found');
  const paid = await C.db.q('SELECT COUNT(*) AS n FROM fin_installments WHERE space_id = ? AND debt_id = ? AND paid_entry_id IS NOT NULL', [user.space_id, req.params.id]);
  if (paid.rows[0].n) return C.fail(res, 409, 'has_paid_installments');
  await C.db.q('DELETE FROM fin_installments WHERE space_id = ? AND debt_id = ?', [user.space_id, req.params.id]);
  await C.db.q('DELETE FROM fin_debts WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  C.json(res, 200, { ok: true });
}

/* ---------------- goals ---------------- */
async function listGoals(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT g.id, g.name, g.target, g.target_date, g.account_id, g.status, a.name AS account_name,
            COALESCE((SELECT SUM(c.amount) FROM fin_goal_contribs c WHERE c.goal_id = g.id), 0) AS saved
       FROM fin_goals g LEFT JOIN fin_accounts a ON a.id = g.account_id
      WHERE g.space_id = ? ORDER BY g.created_at ASC`,
    [user.space_id]
  );
  C.json(res, 200, { goals: rows.map((g) => Object.assign({}, g, { pct: g.target ? Math.round((g.saved / g.target) * 100) : 0 })) });
}

async function createGoal(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const name = C.clean(body.name, 80);
  if (!name) return C.fail(res, 400, 'name_required');
  const target = C.parseAmount(body.target);
  if (target === null || target <= 0) return C.fail(res, 400, 'amount_invalid');
  const accountId = String(body.account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [accountId, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  const id = C.newId('gl');
  await C.db.q('INSERT INTO fin_goals (id, space_id, name, target, target_date, account_id, status, idem, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    [id, user.space_id, name, target, C.validDate(body.target_date) || null, accountId, 'open', idem(req, body), C.nowIso()]);
  C.json(res, 201, { id });
}

async function contributeGoal(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const goal = await C.db.q('SELECT * FROM fin_goals WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  const g = goal.rows[0];
  if (!g) return C.fail(res, 404, 'not_found');
  const amount = C.parseAmount(body.amount);
  if (amount === null || amount <= 0) return C.fail(res, 400, 'amount_invalid');
  const from = String(body.from_account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [from, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  if (from === g.account_id) return C.fail(res, 400, 'same_account');
  const key = idem(req, body);
  const out = await C.postEntry({
    spaceId: user.space_id, type: 'transfer', entryDate: C.validDate(body.entry_date) || C.today(),
    description: 'ادخار - ' + g.name, categoryId: null, note: '', idem: key,
    lines: [{ account_id: g.account_id, debit: amount }, { account_id: from, credit: amount }],
    currency: 'SAR', createdBy: user.id,
  });
  await C.db.q('INSERT INTO fin_goal_contribs (id, space_id, goal_id, amount, entry_id, created_at) VALUES (?,?,?,?,?,?)',
    [C.newId('gc'), user.space_id, g.id, amount, out.id, C.nowIso()]);
  C.json(res, 201, { entry_id: out.id });
}

async function deleteGoal(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const c = await C.db.q('SELECT COUNT(*) AS n FROM fin_goal_contribs WHERE space_id = ? AND goal_id = ?', [user.space_id, req.params.id]);
  if (c.rows[0].n) return C.fail(res, 409, 'has_contributions');
  await C.db.q('DELETE FROM fin_goals WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  C.json(res, 200, { ok: true });
}

/* ---------------- subscriptions ---------------- */
async function listSubs(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT s.*, c.name_ar, c.name_en, c.color, a.name AS account_name
       FROM fin_subs s LEFT JOIN fin_categories c ON c.id = s.category_id
       LEFT JOIN fin_accounts a ON a.id = s.account_id
      WHERE s.space_id = ? ORDER BY s.status ASC, s.next_due ASC`,
    [user.space_id]
  );
  C.json(res, 200, { subscriptions: rows });
}

async function createSub(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const name = C.clean(body.name, 80);
  if (!name) return C.fail(res, 400, 'name_required');
  const amount = C.parseAmount(body.amount);
  if (amount === null || amount <= 0) return C.fail(res, 400, 'amount_invalid');
  const cycle = CYCLES[body.cycle] ? body.cycle : 'monthly';
  const nextDue = C.validDate(body.next_due) || C.today();
  const categoryId = body.category_id ? String(body.category_id) : null;
  if (categoryId) {
    const cat = await C.db.q('SELECT id FROM fin_categories WHERE id = ? AND space_id = ?', [categoryId, user.space_id]);
    if (!cat.rows.length) return C.fail(res, 400, 'category_invalid');
  }
  const accountId = String(body.account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [accountId, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  const id = C.newId('sb');
  await C.db.q('INSERT INTO fin_subs (id, space_id, name, amount, cycle, next_due, category_id, account_id, status, idem, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
    [id, user.space_id, name, amount, cycle, nextDue, categoryId, accountId, 'active', idem(req, body), C.nowIso()]);
  C.json(res, 201, { id });
}

async function paySub(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const sub = await C.db.q('SELECT * FROM fin_subs WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  const s = sub.rows[0];
  if (!s) return C.fail(res, 404, 'not_found');
  const equity = await C.equityAccount(user.space_id);
  const accountId = String(body.account_id || s.account_id || '');
  const acc = await C.db.q('SELECT id FROM fin_accounts WHERE id = ? AND space_id = ? AND archived = 0 AND system = 0', [accountId, user.space_id]);
  if (!acc.rows.length) return C.fail(res, 400, 'account_invalid');
  const key = idem(req, body);
  const out = await C.postEntry({
    spaceId: user.space_id, type: 'expense', entryDate: C.validDate(body.entry_date) || C.today(),
    description: s.name, categoryId: s.category_id, note: '', idem: key,
    lines: [{ account_id: equity, debit: s.amount }, { account_id: accountId, credit: s.amount }],
    currency: 'SAR', createdBy: user.id,
  });
  await C.db.q('UPDATE fin_subs SET next_due = ?, last_paid_at = ?, last_entry_id = ? WHERE id = ? AND space_id = ?',
    [advance(s.next_due, s.cycle, 1), C.nowIso(), out.id, s.id, user.space_id]);
  C.json(res, 201, { entry_id: out.id, next_due: advance(s.next_due, s.cycle, 1) });
}

async function updateSub(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const body = await C.readBody(req);
  const own = await C.db.q('SELECT id FROM fin_subs WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  if (!own.rows.length) return C.fail(res, 404, 'not_found');
  const sets = [];
  const args = [];
  if (body.name !== undefined) { sets.push('name = ?'); args.push(C.clean(body.name, 80)); }
  if (body.amount !== undefined) {
    const a = C.parseAmount(body.amount);
    if (a === null || a <= 0) return C.fail(res, 400, 'amount_invalid');
    sets.push('amount = ?'); args.push(a);
  }
  if (body.cycle !== undefined && CYCLES[body.cycle]) { sets.push('cycle = ?'); args.push(body.cycle); }
  if (body.next_due !== undefined && C.validDate(body.next_due)) { sets.push('next_due = ?'); args.push(body.next_due); }
  if (body.status !== undefined && ['active', 'paused'].includes(body.status)) { sets.push('status = ?'); args.push(body.status); }
  if (!sets.length) return C.fail(res, 400, 'nothing_to_update');
  args.push(req.params.id, user.space_id);
  await C.db.q('UPDATE fin_subs SET ' + sets.join(', ') + ' WHERE id = ? AND space_id = ?', args);
  C.json(res, 200, { ok: true });
}

async function deleteSub(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  await C.db.q('DELETE FROM fin_subs WHERE id = ? AND space_id = ?', [req.params.id, user.space_id]);
  C.json(res, 200, { ok: true });
}

/* ---------------- alerts ---------------- */
async function alerts(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const today = C.today();
  const { start, end } = monthBounds(today.slice(0, 7));
  const out = [];
  const budgets = await C.db.q(
    `SELECT b.amount, c.name_ar, c.name_en,
            COALESCE((SELECT SUM(e.total * (CASE WHEN e.reverses_id IS NULL THEN 1 ELSE -1 END))
                        FROM fin_journal_entries e
                       WHERE e.space_id = b.space_id AND e.status = 'posted' AND e.type = 'expense'
                         AND e.category_id = b.category_id AND e.entry_date BETWEEN ? AND ?), 0) AS spent
       FROM fin_budgets b JOIN fin_categories c ON c.id = b.category_id
      WHERE b.space_id = ? AND b.archived = 0`,
    [start, end, user.space_id]
  );
  budgets.rows.forEach((b) => {
    const pct = b.amount ? (b.spent / b.amount) * 100 : 0;
    if (pct >= 100) out.push({ kind: 'budget_over', severity: 'high', name_ar: b.name_ar, name_en: b.name_en, pct: Math.round(pct), spent: b.spent, amount: b.amount });
    else if (pct >= 80) out.push({ kind: 'budget_near', severity: 'med', name_ar: b.name_ar, name_en: b.name_en, pct: Math.round(pct), spent: b.spent, amount: b.amount });
  });
  const inst = await C.db.q(
    `SELECT i.amount, i.due_date, d.party, d.direction FROM fin_installments i JOIN fin_debts d ON d.id = i.debt_id
      WHERE i.space_id = ? AND i.paid_entry_id IS NULL AND i.due_date <= ? ORDER BY i.due_date ASC LIMIT 20`,
    [user.space_id, addDays(today, 7)]
  );
  inst.rows.forEach((i) => out.push({ kind: 'installment_due', severity: i.due_date < today ? 'high' : 'med', party: i.party, amount: i.amount, due_date: i.due_date, direction: i.direction }));
  const subs = await C.db.q(
    "SELECT name, amount, next_due FROM fin_subs WHERE space_id = ? AND status = 'active' AND next_due <= ? ORDER BY next_due ASC LIMIT 20",
    [user.space_id, addDays(today, 7)]
  );
  subs.rows.forEach((s) => out.push({ kind: 'sub_due', severity: s.next_due < today ? 'high' : 'low', name: s.name, amount: s.amount, due_date: s.next_due }));
  const goals = await C.db.q(
    `SELECT g.name, g.target, COALESCE((SELECT SUM(c.amount) FROM fin_goal_contribs c WHERE c.goal_id = g.id), 0) AS saved
       FROM fin_goals g WHERE g.space_id = ? AND g.status = 'open'`,
    [user.space_id]
  );
  goals.rows.forEach((g) => {
    if (g.saved >= g.target) out.push({ kind: 'goal_reached', severity: 'low', name: g.name, target: g.target, saved: g.saved });
  });
  C.json(res, 200, { alerts: out });
}

module.exports = {
  listBudgets, saveBudget, deleteBudget,
  listDebts, createDebt, payInstallment, deleteDebt,
  listGoals, createGoal, contributeGoal, deleteGoal,
  listSubs, createSub, updateSub, deleteSub, paySub,
  alerts,
};
