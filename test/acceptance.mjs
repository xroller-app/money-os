// Acceptance tests for Finance OS phase 1. Usage: BASE_URL=http://localhost:10000 node test/acceptance.mjs
const BASE = (process.env.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
let failures = 0;
let passes = 0;

function ok(cond, label, extra) {
  if (cond) { passes++; console.log('  PASS  ' + label); }
  else { failures++; console.log('  FAIL  ' + label + (extra ? ' :: ' + JSON.stringify(extra) : '')); }
}

function jar() {
  const store = {};
  return {
    header() { return Object.entries(store).map(([k, v]) => k + '=' + v).join('; '); },
    absorb(res) {
      const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
      raw.forEach((c) => {
        const [pair] = c.split(';');
        const i = pair.indexOf('=');
        store[pair.slice(0, i)] = pair.slice(i + 1);
      });
    },
  };
}

async function call(j, method, path, body, headers) {
  const h = Object.assign({ 'Content-Type': 'application/json' }, headers || {});
  if (j && j.header()) h.Cookie = j.header();
  const res = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  if (j) j.absorb(res);
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('json')) data = await res.json().catch(() => null);
  else data = await res.text();
  return { status: res.status, data };
}

const stamp = Date.now();
const A = { email: 'test_a_' + stamp + '@example.com', password: 'Passw0rd!123', name: 'Test A' };
const B = { email: 'test_b_' + stamp + '@example.com', password: 'Passw0rd!123', name: 'Test B' };

async function main() {
  console.log('BASE', BASE);

  const health = await call(null, 'GET', '/api/health');
  ok(health.status === 200 && health.data.ok === true, 'health endpoint', health.data);
  console.log('  db:', JSON.stringify(health.data && health.data.db));

  const ja = jar();
  const su = await call(ja, 'POST', '/api/auth/signup', A);
  ok(su.status === 201, 'signup creates account', su.data);
  const me = await call(ja, 'GET', '/api/me');
  ok(me.status === 200 && me.data.user.email === A.email, 'session works after signup');

  const accs0 = await call(ja, 'GET', '/api/accounts');
  ok(accs0.data.accounts.length === 1, 'signup seeds exactly one personal wallet');
  const wallet = accs0.data.accounts[0];
  ok(wallet.balance === 0, 'new wallet balance is zero');

  // income
  const inc = await call(ja, 'POST', '/api/entries', {
    type: 'income', amount: '1000.00', entry_date: today(), account_id: wallet.id, description: 'Salary test',
  }, { 'Idempotency-Key': 'k-inc-' + stamp });
  ok(inc.status === 201, 'income posted', inc.data);

  let accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  ok(accs[0].balance === 100000, 'balance = 1000.00 after income', accs[0].balance);

  // duplicate submit with the same idempotency key
  const dup = await call(ja, 'POST', '/api/entries', {
    type: 'income', amount: '1000.00', entry_date: today(), account_id: wallet.id, description: 'Salary test',
  }, { 'Idempotency-Key': 'k-inc-' + stamp });
  ok(dup.status === 200 && dup.data.duplicate === true, 'duplicate submit is ignored (idempotency)', dup.data);
  accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  ok(accs[0].balance === 100000, 'balance unchanged after duplicate submit', accs[0].balance);

  // expense with a category
  const cats = (await call(ja, 'GET', '/api/categories')).data.categories;
  const food = cats.find((c) => c.kind === 'expense');
  const exp = await call(ja, 'POST', '/api/entries', {
    type: 'expense', amount: '200.50', entry_date: today(), account_id: wallet.id,
    category_id: food.id, description: 'Lunch test',
  }, { 'Idempotency-Key': 'k-exp-' + stamp });
  ok(exp.status === 201, 'expense posted', exp.data);
  accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  ok(accs[0].balance === 79950, 'balance = 799.50 after expense', accs[0].balance);

  // second account + transfer
  const acc2 = await call(ja, 'POST', '/api/accounts', { name: 'Test Bank', type: 'bank', opening: '0' }, { 'Idempotency-Key': 'k-acc-' + stamp });
  ok(acc2.status === 201, 'second account created', acc2.data);
  const tr = await call(ja, 'POST', '/api/entries', {
    type: 'transfer', amount: '300', entry_date: today(), from_account_id: wallet.id, to_account_id: acc2.data.id,
  }, { 'Idempotency-Key': 'k-tr-' + stamp });
  ok(tr.status === 201, 'transfer posted', tr.data);

  accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  const w2 = accs.find((a) => a.id === wallet.id);
  const b2 = accs.find((a) => a.id === acc2.data.id);
  ok(w2.balance === 49950, 'source balance = 499.50 after transfer', w2.balance);
  ok(b2.balance === 30000, 'destination balance = 300.00 after transfer', b2.balance);

  const sum = (await call(ja, 'GET', '/api/summary')).data;
  ok(sum.income === 100000, 'income total is not doubled by the transfer', sum.income);
  ok(sum.expense === 20050, 'expense total is not affected by the transfer', sum.expense);
  ok(sum.total_balance === 79950, 'total balance across accounts = 799.50', sum.total_balance);

  // double-click on transfer: same key twice
  const tr2 = await call(ja, 'POST', '/api/entries', {
    type: 'transfer', amount: '300', entry_date: today(), from_account_id: wallet.id, to_account_id: acc2.data.id,
  }, { 'Idempotency-Key': 'k-tr-' + stamp });
  ok(tr2.status === 200 && tr2.data.duplicate === true, 'duplicate transfer ignored');
  accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  ok(accs.find((a) => a.id === acc2.data.id).balance === 30000, 'destination balance unchanged after duplicate');

  // reversal (no delete/edit of posted entries)
  const rev = await call(ja, 'POST', '/api/entries/' + exp.data.id + '/reverse', {}, { 'Idempotency-Key': 'k-rev-' + stamp });
  ok(rev.status === 201, 'expense reversed with a counter-entry', rev.data);
  accs = (await call(ja, 'GET', '/api/accounts')).data.accounts;
  ok(accs.find((a) => a.id === wallet.id).balance === 70000, 'balance restored to 700.00 after reversal', accs.find((a) => a.id === wallet.id).balance);
  const sum2 = (await call(ja, 'GET', '/api/summary')).data;
  ok(sum2.expense === 0, 'expense total nets to zero after reversal', sum2.expense);
  const rev2 = await call(ja, 'POST', '/api/entries/' + exp.data.id + '/reverse', {}, { 'Idempotency-Key': 'k-rev2-' + stamp });
  ok(rev2.status === 409, 'cannot reverse the same entry twice', rev2.status);

  // unbalanced / invalid writes rejected
  const bad = await call(ja, 'POST', '/api/entries', { type: 'income', amount: 'abc', account_id: wallet.id }, { 'Idempotency-Key': 'k-bad-' + stamp });
  ok(bad.status === 400, 'invalid amount rejected', bad.data);
  const bad2 = await call(ja, 'POST', '/api/entries', { type: 'transfer', amount: '10', from_account_id: wallet.id, to_account_id: wallet.id }, { 'Idempotency-Key': 'k-bad2-' + stamp });
  ok(bad2.status === 400 && bad2.data.error === 'same_account', 'same-account transfer rejected', bad2.data);
  const noAuth = await call(null, 'POST', '/api/entries', { type: 'income', amount: '5' });
  ok(noAuth.status === 401, 'unauthenticated write rejected', noAuth.status);

  // reports + csv
  const monthly = await call(ja, 'GET', '/api/reports/monthly?months=3');
  ok(monthly.status === 200 && monthly.data.months.length === 3, 'monthly report returns 3 months');
  const bycat = await call(ja, 'GET', '/api/reports/categories?kind=expense');
  ok(bycat.status === 200, 'category report works', bycat.status);
  const csv = await call(ja, 'GET', '/api/export.csv');
  ok(typeof csv.data === 'string' && csv.data.includes('date,type,description'), 'CSV export has a header row');

  // isolation between users
  const jb = jar();
  const su2 = await call(jb, 'POST', '/api/auth/signup', B);
  ok(su2.status === 201, 'second user signs up');
  const bEntries = await call(jb, 'GET', '/api/entries');
  ok(bEntries.data.entries.length === 0, 'second user sees none of the first user\'s entries', bEntries.data.total);
  const bAccs = await call(jb, 'GET', '/api/accounts');
  ok(bAccs.data.accounts.length === 1 && bAccs.data.accounts[0].balance === 0, 'second user has their own empty wallet');
  const bRev = await call(jb, 'POST', '/api/entries/' + inc.data.id + '/reverse', {}, { 'Idempotency-Key': 'k-x-' + stamp });
  ok(bRev.status === 404, 'second user cannot touch the first user\'s entry', bRev.status);
  const bAccPatch = await call(jb, 'PATCH', '/api/accounts/' + wallet.id, { name: 'hacked' });
  ok(bAccPatch.status === 404, 'second user cannot edit the first user\'s account', bAccPatch.status);
  const aStill = (await call(ja, 'GET', '/api/accounts')).data.accounts.find((a) => a.id === wallet.id);
  ok(aStill.name !== 'hacked', 'first user\'s account untouched');

  // login/logout
  const jl = jar();
  const lg = await call(jl, 'POST', '/api/auth/login', { email: A.email, password: A.password });
  ok(lg.status === 200, 'login works');
  const wrong = await call(jar(), 'POST', '/api/auth/login', { email: A.email, password: 'nope' });
  ok(wrong.status === 401, 'wrong password rejected');
  await call(jl, 'POST', '/api/auth/logout');
  const after = await call(jl, 'GET', '/api/me');
  ok(after.status === 401, 'logout invalidates the session');

  console.log('\n' + passes + ' passed, ' + failures + ' failed');
  console.log('TEST_USERS ' + A.email + ' ' + B.email);
  if (failures) process.exit(1);
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

main().catch((e) => { console.error('test crashed', e); process.exit(1); });
