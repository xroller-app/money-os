// Bank SMS bridge tests: device tokens, HTTPS guard, parsing, dedupe, review queue, isolation.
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
ok(dev.status === 201 && /^[0-9a-f]{48}$/.test(dev.data.token), 'device created with a one-time token', dev.data && dev.data.token && dev.data.token.slice(0, 6));
const token = dev.data.token;
ok((await call(j, 'GET', '/api/devices')).data.devices.length === 1, 'device listed');

// HTTPS guard + token guard
if (BASE.startsWith('http://')) {
  ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x', body: 'x' }] }, { 'X-Forwarded-Proto': 'http' })).status === 400, 'plain HTTP ingest refused');
} else {
  // behind the HTTPS proxy every request arrives as https, so the guard is exercised locally only
  console.log('  SKIP  plain HTTP ingest refused (running against an https host)');
}
const H = { 'X-Forwarded-Proto': 'https' };
ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x', body: 'x' }] }, H)).status === 401, 'missing device token refused');
ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'x', body: 'x' }] }, { ...H, 'X-Device-Token': 'deadbeef' })).status === 401, 'bad device token refused');

const debitSms = 'مصرف الراجحي: تم خصم مبلغ 250.00 ر.س من بطاقتك المنتهية بـ 5678 لدى بنده المدينة. رصيدك الحالي 11750.00 ر.س';
const creditSms = 'مصرف الراجحي: تم إيداع راتب بمبلغ 12,000.00 ر.س في حسابك المنتهي بـ 5678. رصيدك 23750.00 ر.س';
let ing = await call(null, 'POST', '/api/bank/sms', { messages: [
  { id: 'm1', sender: 'RajhiBank', body: debitSms, received_at: new Date().toISOString().slice(0, 10) },
  { id: 'm2', sender: 'RajhiBank', body: creditSms, received_at: new Date().toISOString().slice(0, 10) },
] }, { ...H, 'X-Device-Token': token });
ok(ing.status === 200 && ing.data.posted === 2, 'two Rajhi messages posted', ing.data);
let sum = (await call(j, 'GET', '/api/summary')).data;
ok(sum.income === 1200000 && sum.expense === 25000, 'amounts landed as income and expense', sum);
ok(sum.total_balance === 1175000, 'balance reflects both messages', sum.total_balance);

const entries = (await call(j, 'GET', '/api/entries')).data.entries;
const debitEntry = entries.find((e) => e.total === 25000);
ok(debitEntry && debitEntry.description.includes('بنده'), 'merchant captured in the description', debitEntry && debitEntry.description);
ok(debitEntry && debitEntry.note && debitEntry.note.includes('5678'), 'card tail kept as a note', debitEntry && debitEntry.note);

// the same message again is skipped
ing = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm1', sender: 'RajhiBank', body: debitSms }] }, { ...H, 'X-Device-Token': token });
ok(ing.data.skipped === 1 && ing.data.posted === 0, 'same message id is skipped', ing.data);

// an unparsed message is flagged, never posted, and its digits are masked
ing = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm3', sender: 'RajhiBank', body: 'مصرف الراجحي: رمز التحقق 123456 لا تشاركه مع أحد' }] }, { ...H, 'X-Device-Token': token });
ok(ing.data.review === 1 && ing.data.posted === 0, 'unrecognised message goes to review', ing.data);
const inbox = (await call(j, 'GET', '/api/sms/inbox')).data.messages;
const flagged = inbox.find((m) => m.status === 'needs_review');
ok(!!flagged, 'flagged message visible in the inbox');
ok(flagged && !/\d/.test(flagged.preview || ''), 'stored preview has no digits', flagged && flagged.preview);
ok(!JSON.stringify(inbox).includes('رمز التحقق 123456'), 'full message text is never stored');

// dedupe against a statement import: same amount, nearby date
const today = new Date().toISOString().slice(0, 10);
await call(j, 'POST', '/api/import/commit', { account_id: wallet, fingerprint: 'sms-dup', items: [
  { date: today, description: 'صيدلية النهدي', amount: 8000, balance: null, hash: 'hash' + ts, kind: 'debit' },
] });
ing = await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm4', sender: 'RajhiBank', body: 'مصرف الراجحي: تم خصم مبلغ 80.00 ر.س من بطاقتك المنتهية بـ 5678 لدى صيدلية النهدي. رصيدك 11670.00 ر.س', received_at: today }] }, { ...H, 'X-Device-Token': token });
ok(ing.data.duplicates === 1 && ing.data.posted === 0, 'SMS matching an imported statement is not posted twice', ing.data);

// revoked device loses access
await call(j, 'DELETE', '/api/devices/' + dev.data.id);
ok((await call(null, 'POST', '/api/bank/sms', { messages: [{ id: 'm5', body: debitSms }] }, { ...H, 'X-Device-Token': token })).status === 401, 'revoked device token refused');

// isolation
const j2 = jar();
await call(j2, 'POST', '/api/auth/signup', { name: 'SMS Other', email: 'test_sms2_' + ts + '@example.com', password: 'Passw0rd!123' });
ok((await call(j2, 'GET', '/api/sms/inbox')).data.messages.length === 0, 'another user sees no messages');
ok((await call(j2, 'GET', '/api/devices')).data.devices.length === 0, 'another user sees no devices');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
