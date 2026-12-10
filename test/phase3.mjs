// Phase 3 acceptance tests: net worth, cash flow, richer exports, isolation.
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
  return { status: res.status, data: ct.includes('json') ? await res.json().catch(() => null) : await res.text(), headers: res.headers };
}
const today = () => new Date().toISOString().slice(0, 10);
const ts = Date.now();

const j = jar();
const email = 'test_p3_' + ts + '@example.com';
const su = await call(j, 'POST', '/api/auth/signup', { name: 'P3 Test', email, password: 'Passw0rd!123' });
ok(su.status === 201, 'signup');
const accs = (await call(j, 'GET', '/api/accounts')).data.accounts;
const wallet = accs[0].id;
const cats = (await call(j, 'GET', '/api/categories')).data.categories;
const food = cats.find((c) => c.name_en === 'Food & Dining');
const salary = cats.find((c) => c.name_en === 'Salary');

// an empty account starts at net worth zero
let nw = (await call(j, 'GET', '/api/reports/networth')).data;
ok(nw.net_worth === 0 && nw.total_assets === 0, 'fresh user has zero net worth', nw);

const savings = (await call(j, 'POST', '/api/accounts', { name: 'Savings P3', type: 'savings' }, { 'Idempotency-Key': 'p3-a-' + ts })).data.id;
await call(j, 'POST', '/api/entries', { type: 'income', amount: '5000', account_id: wallet, category_id: salary.id, description: 'salary' }, { 'Idempotency-Key': 'p3-i-' + ts });
await call(j, 'POST', '/api/entries', { type: 'expense', amount: '800', account_id: wallet, category_id: food.id, description: 'groceries' }, { 'Idempotency-Key': 'p3-e-' + ts });
const tr = await call(j, 'POST', '/api/entries', { type: 'transfer', amount: '1000', from_account_id: wallet, to_account_id: savings, description: 'move to savings' }, { 'Idempotency-Key': 'p3-t-' + ts });
ok(tr.status === 201, 'transfer posted', tr.data);

nw = (await call(j, 'GET', '/api/reports/networth')).data;
ok(nw.total_assets === 420000, 'assets = 5000 income - 800 expense (transfer nets out)', nw.total_assets);
ok(nw.net_worth === 420000, 'net worth equals assets with no debts', nw.net_worth);
const accMap = {};
nw.accounts.forEach((a) => { accMap[a.name] = a.balance; });
ok(accMap['Savings P3'] === 100000, 'transfer landed in the savings account', accMap);

// liabilities and receivables
const dOwe = await call(j, 'POST', '/api/debts', { direction: 'owe', party: 'Landlord', total: '1000', installments: 2, start_date: today(), account_id: wallet }, { 'Idempotency-Key': 'p3-d1-' + ts });
ok(dOwe.status === 201, 'debt I owe created', dOwe.data);
nw = (await call(j, 'GET', '/api/reports/networth')).data;
ok(nw.total_liabilities === 100000, 'liabilities show 1000 remaining', nw.total_liabilities);
ok(nw.net_worth === 320000, 'net worth = assets - liabilities', nw.net_worth);

await call(j, 'POST', '/api/debts', { direction: 'owed', party: 'Ahmed', total: '500', installments: 1, start_date: today(), account_id: wallet }, { 'Idempotency-Key': 'p3-d2-' + ts });
nw = (await call(j, 'GET', '/api/reports/networth')).data;
ok(nw.total_receivables === 50000, 'receivable shows 500', nw.total_receivables);
ok(nw.net_worth === 370000, 'net worth adds what is owed to me', nw.net_worth);

// paying an installment cuts the liability, not the balance twice
await call(j, 'POST', '/api/debts/' + dOwe.data.id + '/pay', {}, { 'Idempotency-Key': 'p3-dp-' + ts });
nw = (await call(j, 'GET', '/api/reports/networth')).data;
ok(nw.total_liabilities === 50000, 'paid installment reduces the liability', nw.total_liabilities);
ok(nw.net_worth === 370000, 'net worth after paying: assets down 500, liability down 500, receivable intact', nw.net_worth);

// cash flow
const cf = (await call(j, 'GET', '/api/reports/cashflow?months=3')).data;
const thisMonth = cf.months[cf.months.length - 1];
ok(thisMonth.income === 500000, 'cash flow income is the salary', thisMonth.income);
ok(thisMonth.expense === 130000, 'cash flow expense counts groceries + installment, not the transfer', thisMonth.expense);
ok(cf.total_net === 370000, 'cash flow net over the window', cf.total_net);
ok(cf.savings_rate === 74, 'savings rate is 74%', cf.savings_rate);
ok(cf.months.length === 3, 'cash flow returns the requested window', cf.months.length);

// exports
const entries = await call(j, 'GET', '/api/export.csv?from=' + today() + '&to=' + today());
ok(entries.status === 200 && /text\/csv/.test(entries.headers.get('content-type')), 'entries CSV downloads');
ok(entries.data.includes('move to savings') && entries.data.includes('transfer'), 'entries CSV contains the transfer row', entries.data.split('\n')[0]);

const accCsv = await call(j, 'GET', '/api/export/accounts.csv');
ok(accCsv.status === 200 && accCsv.data.includes('Savings P3'), 'accounts CSV lists the account');
ok(accCsv.data.includes('1000.00') && accCsv.data.includes('2700.00'), 'accounts CSV carries the computed balances', accCsv.data);

await call(j, 'POST', '/api/budgets', { category_id: food.id, amount: '1200' }, { 'Idempotency-Key': 'p3-b-' + ts });
const planCsv = await call(j, 'GET', '/api/export/planning.csv');
ok(planCsv.status === 200 && planCsv.data.includes('budget') && planCsv.data.includes('Landlord'), 'planning CSV has budgets and debts');

const backup = await call(j, 'GET', '/api/export/backup.json');
ok(backup.status === 200 && /json/.test(backup.headers.get('content-type')), 'backup JSON downloads');
const b = typeof backup.data === 'string' ? JSON.parse(backup.data) : backup.data;
ok(Array.isArray(b.journal_entries) && b.journal_entries.length >= 4, 'backup holds the journal entries', b.journal_entries && b.journal_entries.length);
const debits = b.journal_lines.reduce((s, l) => s + l.debit, 0);
const credits = b.journal_lines.reduce((s, l) => s + l.credit, 0);
ok(debits === credits && debits > 0, 'every exported entry balances (debits = credits)', { debits, credits });
ok(b.accounts.filter((a) => !a.system).length === 2 && b.profile.email === email, 'backup has accounts and the profile');
ok(!JSON.stringify(b).includes('pass_hash'), 'backup never contains password hashes');

// isolation
const j2 = jar();
await call(j2, 'POST', '/api/auth/signup', { name: 'P3 Other', email: 'test_p3b_' + ts + '@example.com', password: 'Passw0rd!123' });
const nw2 = (await call(j2, 'GET', '/api/reports/networth')).data;
ok(nw2.net_worth === 0 && nw2.accounts.length === 1, 'second user sees only their own net worth', nw2);
const b2raw = (await call(j2, 'GET', '/api/export/backup.json')).data;
const b2 = typeof b2raw === 'string' ? JSON.parse(b2raw) : b2raw;
ok(b2.journal_entries.length === 0, 'second user backup is empty');
const acc2 = (await call(j2, 'GET', '/api/export/accounts.csv')).data;
ok(!acc2.includes('Savings P3'), 'second user export never leaks another account');
const cf2 = (await call(j2, 'GET', '/api/reports/cashflow?months=3')).data;
ok(cf2.total_income === 0 && cf2.total_expense === 0, 'second user cash flow is empty');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
