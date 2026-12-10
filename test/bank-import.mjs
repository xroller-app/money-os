// Bank statement import tests: preview, balance chain, dedupe, commit, isolation.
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
const ts = Date.now();
const j = jar();
await call(j, 'POST', '/api/auth/signup', { name: 'Import Test', email: 'test_imp_' + ts + '@example.com', password: 'Passw0rd!123' });
const wallet = (await call(j, 'GET', '/api/accounts')).data.accounts[0].id;

const rows = [
  { date: '2026-12-01', description: 'راتب شهر ديسمبر', amount: '12000.00', balance: '12000.00' },
  { date: '2026-12-02', description: 'بنده المدينة', amount: '250.00', balance: '11750.00' },
  { date: '2026-12-03', description: 'STC فاتورة الجوال', amount: '300.00', balance: '11450.00' },
  { date: '2026-12-04', description: 'تحويل من أحمد', amount: '500.00', balance: '11950.00' },
];

let pv = await call(j, 'POST', '/api/import/preview', { rows, account_id: wallet });
ok(pv.status === 200, 'preview returns 200', pv.data && pv.data.error);
ok(pv.data.counts.rows === 4, 'all four rows parsed', pv.data.counts);
ok(pv.data.counts.duplicates === 0 && pv.data.counts.needs_review === 0, 'nothing flagged on a clean statement', pv.data.counts);
ok(pv.data.rows[0].kind === 'credit' && pv.data.rows[1].kind === 'debit' && pv.data.rows[3].kind === 'credit',
  'direction comes from the running balance', pv.data.rows.map((r) => r.kind));
ok(pv.data.totals.credit === 1250000 && pv.data.totals.debit === 55000, 'totals split credit and debit', pv.data.totals);
const cats = (await call(j, 'GET', '/api/categories')).data.categories;
const catName = (id) => (cats.find((c) => c.id === id) || {}).name_en;
ok(catName(pv.data.rows[0].category_id) === 'Salary', 'salary row auto-categorised', catName(pv.data.rows[0].category_id));
ok(catName(pv.data.rows[1].category_id) === 'Food & Dining', 'market row auto-categorised', catName(pv.data.rows[1].category_id));
ok(catName(pv.data.rows[2].category_id) === 'Telecom', 'telecom row auto-categorised', catName(pv.data.rows[2].category_id));
ok(pv.data.already_imported === false, 'statement not imported yet');

// commit everything
const items = pv.data.rows.map((r) => ({ date: r.date, description: r.description, amount: r.amount, balance: r.balance, hash: r.hash, kind: r.kind, category_id: r.category_id }));
let cm = await call(j, 'POST', '/api/import/commit', { account_id: wallet, fingerprint: pv.data.fingerprint, items });
ok(cm.status === 201 && cm.data.imported === 4, 'all rows committed', cm.data);
ok(cm.data.encrypted === true, 'stored statement payload is encrypted');
const sum = (await call(j, 'GET', '/api/summary')).data;
ok(sum.total_balance === 1195000, 'balance matches the statement closing balance', sum.total_balance);
ok(sum.income === 1250000 && sum.expense === 55000, 'income and expense split correctly', sum);

// re-import the same statement
pv = await call(j, 'POST', '/api/import/preview', { rows, account_id: wallet });
ok(pv.data.counts.duplicates === 4, 'every row is a duplicate on re-upload', pv.data.counts);
ok(pv.data.already_imported === true, 'same statement recognised');
const dupItems = pv.data.rows.map((r) => ({ date: r.date, description: r.description, amount: r.amount, balance: r.balance, hash: r.hash, kind: r.kind }));
cm = await call(j, 'POST', '/api/import/commit', { account_id: wallet, fingerprint: pv.data.fingerprint, items: dupItems });
ok(cm.status === 201 && cm.data.imported === 0 && cm.data.skipped.length === 4, 'nothing double-posted on re-import', cm.data);
const sum2 = (await call(j, 'GET', '/api/summary')).data;
ok(sum2.total_balance === 1195000, 'balance unchanged after the duplicate upload', sum2.total_balance);

// a broken balance chain is flagged for review
const badRows = [
  { date: '2026-12-05', description: 'صيدلية النهدي', amount: '80.00', balance: '11870.00' },
  { date: '2026-12-06', description: 'مطعم', amount: '120.00', balance: '10000.00' },
];
const pvBad = await call(j, 'POST', '/api/import/preview', { rows: badRows, account_id: wallet });
ok(pvBad.data.rows[1].balance_ok === false && pvBad.data.rows[1].note === 'balance_chain', 'broken running balance is flagged', pvBad.data.rows[1]);
ok(pvBad.data.counts.needs_review === 1, 'review count reflects the flagged row', pvBad.data.counts);

// invalid rows are skipped, never posted
const badItem = await call(j, 'POST', '/api/import/commit', { account_id: wallet, fingerprint: 'x', items: [{ date: '', description: 'no date', amount: '10', kind: 'debit' }] });
ok(badItem.data.imported === 0 && badItem.data.skipped[0].reason === 'invalid', 'row without a date is skipped', badItem.data);

// history
const hist = await call(j, 'GET', '/api/import/history');
ok(hist.data.statements.length === 1 && hist.data.statements[0].imported_count === 4, 'statement history recorded', hist.data.statements.length);

// a learned rule applies on the next import
const pvRule = await call(j, 'POST', '/api/import/preview', {
  rows: [{ date: '2026-12-07', description: 'بنده المدينة', amount: '90.00', balance: '11900.00' }],
  account_id: wallet,
});
ok(catName(pvRule.data.rows[0].category_id) === 'Food & Dining', 'learned rule re-applies on the next statement', catName(pvRule.data.rows[0].category_id));

// isolation
const j2 = jar();
await call(j2, 'POST', '/api/auth/signup', { name: 'Import Other', email: 'test_imp2_' + ts + '@example.com', password: 'Passw0rd!123' });
const pv2 = await call(j2, 'POST', '/api/import/preview', { rows, account_id: wallet });
ok(pv2.data.counts.duplicates === 0, 'another user sees no duplicates from my statement', pv2.data.counts);
ok(pv2.status === 200, 'preview still works for them');
ok((await call(j2, 'GET', '/api/import/history')).data.statements.length === 0, 'another user has no statement history');
ok((await call(j2, 'POST', '/api/import/commit', { account_id: wallet, items })).status === 400, 'cannot import into someone else\'s account');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
