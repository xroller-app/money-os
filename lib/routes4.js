'use strict';
const C = require('./core');

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function monthsBack(n) {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - (n - 1));
  return d.toISOString().slice(0, 10);
}

// ---- net worth: assets from the ledger, liabilities from open debts ----
async function netWorth(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const acc = await C.db.q(
    `SELECT a.id, a.name, a.type,
            COALESCE(SUM(l.debit - l.credit), 0) AS balance
       FROM fin_accounts a
       LEFT JOIN fin_journal_lines l ON l.account_id = a.id
       LEFT JOIN fin_journal_entries e ON e.id = l.entry_id AND e.status = 'posted'
      WHERE a.space_id = ? AND a.system = 0 AND a.archived = 0
      GROUP BY a.id ORDER BY balance DESC`,
    [user.space_id]
  );
  const debts = await C.db.q(
    `SELECT d.id, d.direction, d.party, d.total, d.status,
            COALESCE(SUM(CASE WHEN i.paid_entry_id IS NULL THEN i.amount ELSE 0 END), 0) AS remaining
       FROM fin_debts d LEFT JOIN fin_installments i ON i.debt_id = d.id
      WHERE d.space_id = ? AND d.status = 'open'
      GROUP BY d.id ORDER BY remaining DESC`,
    [user.space_id]
  );
  const goals = await C.db.q(
    `SELECT g.id, g.name, g.target,
            COALESCE((SELECT SUM(c.amount) FROM fin_goal_contribs c WHERE c.goal_id = g.id), 0) AS saved
       FROM fin_goals g WHERE g.space_id = ? AND g.status = 'open' ORDER BY g.created_at ASC`,
    [user.space_id]
  );
  const accounts = acc.rows.map((a) => ({ id: a.id, name: a.name, type: a.type, balance: a.balance || 0 }));
  const total_assets = accounts.reduce((s, a) => s + a.balance, 0);
  const liabilities = debts.rows.filter((d) => d.direction === 'owe')
    .map((d) => ({ id: d.id, party: d.party, total: d.total, remaining: d.remaining }));
  const receivables = debts.rows.filter((d) => d.direction === 'owed')
    .map((d) => ({ id: d.id, party: d.party, total: d.total, remaining: d.remaining }));
  const total_liabilities = liabilities.reduce((s, d) => s + d.remaining, 0);
  const total_receivables = receivables.reduce((s, d) => s + d.remaining, 0);
  const goals_saved = goals.rows.reduce((s, g) => s + (g.saved || 0), 0);
  C.json(res, 200, {
    currency: user.currency || 'SAR',
    accounts, total_assets,
    liabilities, total_liabilities,
    receivables, total_receivables,
    goals: goals.rows.map((g) => ({ id: g.id, name: g.name, target: g.target, saved: g.saved || 0 })),
    goals_saved,
    net_worth: total_assets + total_receivables - total_liabilities,
  });
}

// ---- cash flow: income vs expense per month + running net + averages ----
async function cashflow(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const u = new URL(req.url, 'http://localhost');
  const months = Math.min(Math.max(Number(u.searchParams.get('months')) || 12, 1), 36);
  const from = monthsBack(months);
  const { rows } = await C.db.q(
    `SELECT substr(entry_date, 1, 7) AS month,
            SUM(CASE WHEN type = 'income' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END) AS income,
            SUM(CASE WHEN type = 'expense' THEN total * (CASE WHEN reverses_id IS NULL THEN 1 ELSE -1 END) ELSE 0 END) AS expense
       FROM fin_journal_entries
      WHERE space_id = ? AND status = 'posted' AND type IN ('income','expense') AND entry_date >= ?
      GROUP BY month`,
    [user.space_id, from]
  );
  const map = {};
  rows.forEach((r) => { map[r.month] = r; });
  const out = [];
  const cur = new Date(from + 'T00:00:00Z');
  let running = 0;
  for (let i = 0; i < months; i++) {
    const key = cur.toISOString().slice(0, 7);
    const r = map[key];
    const income = r ? r.income || 0 : 0;
    const expense = r ? r.expense || 0 : 0;
    running += income - expense;
    out.push({ month: key, income, expense, net: income - expense, cumulative: running });
    cur.setUTCMonth(cur.getUTCMonth() + 1);
  }
  const withData = out.filter((m) => m.income || m.expense);
  const avg_income = withData.length ? Math.round(withData.reduce((s, m) => s + m.income, 0) / withData.length) : 0;
  const avg_expense = withData.length ? Math.round(withData.reduce((s, m) => s + m.expense, 0) / withData.length) : 0;
  const total_income = out.reduce((s, m) => s + m.income, 0);
  const total_expense = out.reduce((s, m) => s + m.expense, 0);
  C.json(res, 200, {
    months: out, active_months: withData.length,
    total_income, total_expense, total_net: total_income - total_expense,
    avg_income, avg_expense,
    savings_rate: total_income > 0 ? Math.round(((total_income - total_expense) / total_income) * 1000) / 10 : 0,
    best_month: withData.length ? withData.reduce((a, b) => (b.net > a.net ? b : a)).month : null,
    worst_month: withData.length ? withData.reduce((a, b) => (b.net < a.net ? b : a)).month : null,
  });
}

// ---- richer exports ----
async function exportAccountsCsv(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const { rows } = await C.db.q(
    `SELECT a.name, a.type, a.archived, a.created_at,
            COALESCE(SUM(CASE WHEN e.status = 'posted' THEN l.debit - l.credit ELSE 0 END), 0) AS balance
       FROM fin_accounts a
       LEFT JOIN fin_journal_lines l ON l.account_id = a.id
       LEFT JOIN fin_journal_entries e ON e.id = l.entry_id
      WHERE a.space_id = ? AND a.system = 0
      GROUP BY a.id ORDER BY a.created_at ASC`,
    [user.space_id]
  );
  const out = [['account', 'type', 'balance', 'archived', 'created_at'].join(',')];
  rows.forEach((r) => out.push([r.name, r.type, (r.balance / 100).toFixed(2), r.archived ? 'yes' : 'no', r.created_at].map(csvCell).join(',')));
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="accounts-' + C.today() + '.csv"',
    'Cache-Control': 'no-store',
  });
  res.end('\ufeff' + out.join('\r\n'));
}

async function exportPlanningCsv(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const [bud, debt, goal, sub] = await Promise.all([
    C.db.q(`SELECT b.amount, c.name_ar, c.name_en FROM fin_budgets b LEFT JOIN fin_categories c ON c.id = b.category_id WHERE b.space_id = ? AND b.archived = 0`, [user.space_id]),
    C.db.q(`SELECT d.direction, d.party, d.total, d.status, d.start_date,
                   COALESCE(SUM(CASE WHEN i.paid_entry_id IS NULL THEN i.amount ELSE 0 END), 0) AS remaining
              FROM fin_debts d LEFT JOIN fin_installments i ON i.debt_id = d.id
             WHERE d.space_id = ? GROUP BY d.id`, [user.space_id]),
    C.db.q(`SELECT g.name, g.target, COALESCE((SELECT SUM(c.amount) FROM fin_goal_contribs c WHERE c.goal_id = g.id), 0) AS saved
              FROM fin_goals g WHERE g.space_id = ?`, [user.space_id]),
    C.db.q(`SELECT name, amount, cycle, next_due, status FROM fin_subs WHERE space_id = ?`, [user.space_id]),
  ]);
  const out = [['kind', 'name', 'detail', 'amount', 'extra'].join(',')];
  bud.rows.forEach((r) => out.push(['budget', r.name_en || r.name_ar || '', '', (r.amount / 100).toFixed(2), ''].map(csvCell).join(',')));
  debt.rows.forEach((r) => out.push(['debt', r.party, r.direction, (r.remaining / 100).toFixed(2), r.status + ' / total ' + (r.total / 100).toFixed(2)].map(csvCell).join(',')));
  goal.rows.forEach((r) => out.push(['goal', r.name, 'saved ' + (r.saved / 100).toFixed(2), (r.target / 100).toFixed(2), ''].map(csvCell).join(',')));
  sub.rows.forEach((r) => out.push(['subscription', r.name, r.cycle, (r.amount / 100).toFixed(2), r.next_due + ' / ' + r.status].map(csvCell).join(',')));
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="planning-' + C.today() + '.csv"',
    'Cache-Control': 'no-store',
  });
  res.end('\ufeff' + out.join('\r\n'));
}

async function exportJson(req, res) {
  const user = await C.requireUser(req, res);
  if (!user) return;
  const sp = user.space_id;
  const [acc, cat, ent, lin, bud, debt, inst, goal, contrib, sub] = await Promise.all([
    C.db.q('SELECT * FROM fin_accounts WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_categories WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_journal_entries WHERE space_id = ? ORDER BY entry_date ASC, created_at ASC', [sp]),
    C.db.q('SELECT * FROM fin_journal_lines WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_budgets WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_debts WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_installments WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_goals WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_goal_contribs WHERE space_id = ?', [sp]),
    C.db.q('SELECT * FROM fin_subs WHERE space_id = ?', [sp]),
  ]);
  const body = JSON.stringify({
    exported_at: new Date().toISOString(),
    app: 'money-os',
    schema: 1,
    profile: { name: user.name, email: user.email, currency: user.currency, lang: user.lang },
    accounts: acc.rows, categories: cat.rows,
    journal_entries: ent.rows, journal_lines: lin.rows,
    budgets: bud.rows, debts: debt.rows, installments: inst.rows,
    goals: goal.rows, goal_contribs: contrib.rows, subscriptions: sub.rows,
  }, null, 2);
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Disposition': 'attachment; filename="money-os-backup-' + C.today() + '.json"',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

module.exports = { netWorth, cashflow, exportAccountsCsv, exportPlanningCsv, exportJson };
