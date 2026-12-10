// Phase 2 acceptance tests: budgets, debts/installments, goals, subscriptions, alerts.
const BASE = (process.env.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
let pass = 0, fail = 0;
const ok = (c, l, x) => { if (c) { pass++; console.log('  PASS  ' + l); } else { fail++; console.log('  FAIL  ' + l + (x !== undefined ? ' :: ' + JSON.stringify(x) : '')); } };
function jar() {
  const store = {};
  return {
    header() { return Object.entries(store).map(([k, v]) => k + '=' + v).join('; '); },
    absorb(res) { (res.headers.getSetCookie ? res.headers.getSetCookie() : []).forEach((c) => { const [p] = c.split(';'); const i = p.indexOf('='); store[p.slice(0, i)] = p.slice(i + 1); }); },
  };
}
async function call(j, method, path, body, headers) {
  const h = Object.assign({ 'Content-Type': 'application/json' }, headers || {});
  if (j && j.header()) h.Cookie = j.header();
  const res = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (j) j.absorb(res);
  const ct = res.headers.get('content-type') || '';
  return { status: res.status, data: ct.includes('json') ? await res.json().catch(() => null) : await res.text() };
}
const today = () => new Date().toISOString().slice(0, 10);
const ts = Date.now();

const j = jar();
const email = 'test_p2_' + ts + '@example.com';
const su = await call(j, 'POST', '/api/auth/signup', { name: 'P2 Test', email, password: 'Passw0rd!123' });
ok(su.status === 201, 'signup');
const accs = (await call(j, 'GET', '/api/accounts')).data.accounts;
const wallet = accs[0].id;
const cats = (await call(j, 'GET', '/api/categories')).data.categories;
const food = cats.find((c) => c.name_en === 'Food & Dining');
const salary = cats.find((c) => c.name_en === 'Salary');

// budget
const bud = await call(j, 'POST', '/api/budgets', { category_id: food.id, amount: '1000' });
ok(bud.status === 201 || bud.status === 200, 'budget created', bud.data);
await call(j, 'POST', '/api/entries', { type: 'income', amount: '5000', account_id: wallet, category_id: salary.id }, { 'Idempotency-Key': 'p2-i-' + ts });
await call(j, 'POST', '/api/entries', { type: 'expense', amount: '850', account_id: wallet, category_id: food.id, description: 'groceries' }, { 'Idempotency-Key': 'p2-e-' + ts });
const budgets = (await call(j, 'GET', '/api/budgets')).data.budgets;
ok(budgets.length === 1 && budgets[0].spent === 85000, 'budget shows 850 spent of 1000', budgets[0]);
ok(budgets[0].pct === 85, 'budget percent is 85', budgets[0].pct);
let alerts = (await call(j, 'GET', '/api/alerts')).data.alerts;
ok(alerts.some((a) => a.kind === 'budget_near'), 'near-budget alert fired');

// debt with 3 installments
const debt = await call(j, 'POST', '/api/debts', { direction: 'owe', party: 'Landlord', total: '3000', installments: 3, start_date: today(), account_id: wallet }, { 'Idempotency-Key': 'p2-d-' + ts });
ok(debt.status === 201 && debt.data.installments === 3, 'debt created with 3 installments', debt.data);
const debts1 = (await call(j, 'GET', '/api/debts')).data.debts;
ok(debts1[0].remaining === 300000, 'debt remaining is 3000', debts1[0].remaining);
const before = (await call(j, 'GET', '/api/summary')).data.total_balance;
const pay = await call(j, 'POST', '/api/debts/' + debt.data.id + '/pay', {}, { 'Idempotency-Key': 'p2-dp-' + ts });
ok(pay.status === 201, 'installment paid', pay.data);
const after = (await call(j, 'GET', '/api/summary')).data.total_balance;
ok(before - after === 100000, 'paying an installment moves 1000 out of the wallet', { before, after });
const debts2 = (await call(j, 'GET', '/api/debts')).data.debts;
ok(debts2[0].paid_count === 1 && debts2[0].remaining === 200000, 'one installment marked paid, 2000 remaining', debts2[0].remaining);

// goal: contribute moves money into the goal account
const savings = (await call(j, 'POST', '/api/accounts', { name: 'Savings', type: 'savings' }, { 'Idempotency-Key': 'p2-a-' + ts })).data.id;
const goal = await call(j, 'POST', '/api/goals', { name: 'Umrah trip', target: '10000', account_id: savings });
ok(goal.status === 201, 'goal created', goal.data);
const contrib = await call(j, 'POST', '/api/goals/' + goal.data.id + '/contribute', { amount: '1500', from_account_id: wallet }, { 'Idempotency-Key': 'p2-g-' + ts });
ok(contrib.status === 201, 'goal contribution posted', contrib.data);
const goals = (await call(j, 'GET', '/api/goals')).data.goals;
ok(goals[0].saved === 150000 && goals[0].pct === 15, 'goal shows 1500 saved (15%)', goals[0]);
const sumAfterGoal = (await call(j, 'GET', '/api/summary')).data;
ok(sumAfterGoal.income === 500000, 'goal contribution is not counted as income', sumAfterGoal.income);
ok(sumAfterGoal.expense === 185000, 'goal contribution is not counted as expense (only groceries + installment)', sumAfterGoal.expense);

// subscription
const sub = await call(j, 'POST', '/api/subs', { name: 'Netflix', amount: '56', cycle: 'monthly', next_due: today(), category_id: food.id, account_id: wallet }, { 'Idempotency-Key': 'p2-s-' + ts });
ok(sub.status === 201, 'subscription created', sub.data);
const paySub = await call(j, 'POST', '/api/subs/' + sub.data.id + '/pay', {}, { 'Idempotency-Key': 'p2-sp-' + ts });
ok(paySub.status === 201, 'subscription paid', paySub.data);
const subs = (await call(j, 'GET', '/api/subs')).data.subscriptions;
ok(subs[0].next_due > today(), 'next due date advanced after paying', subs[0].next_due);
const old = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
await call(j, 'POST', '/api/debts', { direction: 'owed', party: 'Ahmed', total: '500', installments: 2, start_date: old, account_id: wallet }, { 'Idempotency-Key': 'p2-d2-' + ts });
alerts = (await call(j, 'GET', '/api/alerts')).data.alerts;
ok(alerts.some((a) => a.kind === 'installment_due' && a.party === 'Ahmed'), 'overdue installment alert present', alerts);

// isolation
const j2 = jar();
await call(j2, 'POST', '/api/auth/signup', { name: 'P2 Other', email: 'test_p2b_' + ts + '@example.com', password: 'Passw0rd!123' });
ok((await call(j2, 'GET', '/api/budgets')).data.budgets.length === 0, 'second user sees no budgets');
ok((await call(j2, 'GET', '/api/debts')).data.debts.length === 0, 'second user sees no debts');
ok((await call(j2, 'POST', '/api/debts/' + debt.data.id + '/pay', {})).status === 404, 'second user cannot pay the first user\'s debt');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
