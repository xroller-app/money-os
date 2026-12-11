// Bank SMS bridge tests: structured-only ingest, device tokens, dedupe, audit log, isolation.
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
await call(j, 'POST', '/api/auth/signup', { name: 'SMS Test', email: 'test_sms_' + ts + '@example.com', password: 'Passw0rd!123' });
const wallet = (await call(j, 'GET', '/api/accounts')).data.accounts[0].id;

const dev = await call(j, 'POST', '/api/devices', { name: 'Pixel' });
ok(dev.status === 201 && /^[0-9a-f]{48}$/.test(dev.data.token), 'device created with a one-time token');
const token = dev.data.token;
const H = { 'X-Forwarded-Proto': 'https', 'X-Device-Token': token };
const today = new Date().toISOString().slice(0, 10);

// the server refuses any payload that carries message text
let r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x1', kind: 'debit', amount: 25000, merchant: 'بنده', body: 'مصرف الراجحي: تم خصم 250.00' }] }, H);
ok(r.status === 400 && r.data.error === 'raw_text_not_accepted', 'payload with message text is refused', r.data);
r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x2', kind: 'debit', amount: 25000, text: 'OTP 123456' }] }, H);
ok(r.status === 400 && r.data.error === 'raw_text_not_accepted', 'payload with a text field is refused', r.data);
r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x3', kind: 'debit', amount: 25000, merchant: 'بنده', note: 'extra field' }] }, H);
ok(r.status === 400 && r.data.error === 'raw_text_not_accepted', 'unexpected fields are refused, not silently stored', r.data);

// structured transactions are accepted
r = await call(null, 'POST', '/api/bank/sms', { messages: [
  { id: 'm1', kind: 'debit', amount: 25000, merchant: 'بنده المدينة', last4: '5678', received_at: today, sender_label: 'RajhiBank' },
  { id: 'm2', kind: 'credit', amount: 1200000, merchant: 'راتب', last4: '5678', received_at: today, sender_label: 'RajhiBank' },
] }, H);
ok(r.status === 200 && r.data.posted === 2, 'two structured transactions posted', r.data);
const sum = (await call(j, 'GET', '/api/summary')).data;
ok(sum.income === 1200000 && sum.expense === 25000 && sum.total_balance === 1175000, 'balances match the structured rows', sum);

const entries = (await call(j, 'GET', '/api/entries')).data.entries;
const debit = entries.find((e) => e.total === 25000);
ok(debit && debit.description.includes('بنده'), 'merchant becomes the description', debit && debit.description);
ok(debit && debit.note.includes('5678'), 'card tail kept as a note', debit && debit.note);

// the audit log holds exactly what the device sent - structured fields only
const log = (await call(j, 'GET', '/api/bank/ingest-log')).data.entries;
ok(log.length >= 1, 'ingest log recorded');
const keys = new Set();
log[0].payload.forEach((m) => Object.keys(m).forEach((k) => keys.add(k)));
ok([...keys].every((k) => ['id', 'kind', 'amount', 'merchant', 'last4', 'received_at', 'sender_label'].includes(k)),
  'server only ever received transaction fields', [...keys]);
ok(!JSON.stringify(log).toLowerCase().includes('body'), 'no message text anywhere in the audit log');

// a message without a usable kind is not posted
r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm3', kind: 'unknown', amount: 100, merchant: 'x' }] }, H);
ok(r.data.posted === 0 && r.data.review === 1, 'unclassified message goes to review, not the ledger', r.data);

// the same structured message twice is skipped
r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm1', kind: 'debit', amount: 25000, merchant: 'بنده المدينة', last4: '5678', received_at: today }] }, H);
ok(r.data.skipped === 1 && r.data.posted === 0, 'same message id is skipped', r.data);

// dedupe against a statement import
await call(j, 'POST', '/api/import/commit', { account_id: wallet, fingerprint: 'sms-dup', items: [
  { date: today, description: 'صيدلية النهدي', amount: 8000, balance: null, hash: 'hash' + ts, kind: 'debit' },
] });
r = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm4', kind: 'debit', amount: 8000, merchant: 'صيدلية النهدي', last4: '5678', received_at: today }] }, H);
ok(r.data.duplicates === 1 && r.data.posted === 0, 'SMS matching an imported statement is not posted twice', r.data);

// revoked device loses access
await call(j, 'DELETE', '/api/devices/' + dev.data.id);
ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm5', kind: 'debit', amount: 100, merchant: 'x' }] }, H)).status === 401, 'revoked device token refused');
ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm6', kind: 'debit', amount: 100 }] }, { 'X-Forwarded-Proto': 'https' })).status === 401, 'missing token refused');

// isolation
const j2 = jar();
await call(j2, 'POST', '/api/auth/signup', { name: 'SMS Other', email: 'test_sms2_' + ts + '@example.com', password: 'Passw0rd!123' });
ok((await call(j2, 'GET', '/api/sms/inbox')).data.messages.length === 0, 'another user sees no messages');
ok((await call(j2, 'GET', '/api/bank/ingest-log')).data.entries.length === 0, 'another user sees no ingest log');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
