// Phase 4 acceptance tests: spaces (family/business), members, roles, isolation, email edit.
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
const ownerJ = jar(), mateJ = jar(), strangerJ = jar();
const ownerEmail = 'test_p4o_' + ts + '@example.com';
const mateEmail = 'test_p4m_' + ts + '@example.com';
await call(ownerJ, 'POST', '/api/auth/signup', { name: 'Owner P4', email: ownerEmail, password: 'Passw0rd!123' });
await call(mateJ, 'POST', '/api/auth/signup', { name: 'Mate P4', email: mateEmail, password: 'Passw0rd!123' });
await call(strangerJ, 'POST', '/api/auth/signup', { name: 'Stranger P4', email: 'test_p4s_' + ts + '@example.com', password: 'Passw0rd!123' });

// a personal space exists at signup
let sp = (await call(ownerJ, 'GET', '/api/spaces')).data;
ok(sp.spaces.length === 1 && sp.spaces[0].kind === 'personal' && sp.spaces[0].role === 'owner', 'signup creates one personal space', sp.spaces);
const personalId = sp.spaces[0].id;

// create a family space
const fam = await call(ownerJ, 'POST', '/api/spaces', { name: 'عيلة الجعفري', kind: 'family' });
ok(fam.status === 201 && fam.data.kind === 'family', 'family space created', fam.data);
const famId = fam.data.id;
ok((await call(ownerJ, 'POST', '/api/spaces', { name: 'X', kind: 'nonsense' })).status === 400, 'invalid space kind rejected');

// switch into it: a fresh space has its own wallet and no entries
const sw = await call(ownerJ, 'POST', '/api/spaces/' + famId + '/switch', {});
ok(sw.status === 200, 'switched into the family space', sw.data);
let accs = (await call(ownerJ, 'GET', '/api/accounts')).data.accounts;
ok(accs.length === 1, 'family space starts with its own single wallet', accs);
ok((await call(ownerJ, 'GET', '/api/summary')).data.total_balance === 0, 'family space balance starts at zero');

// members
const add = await call(ownerJ, 'POST', '/api/members', { email: mateEmail, role: 'member' });
ok(add.status === 201 && add.data.role === 'member', 'member added by email', add.data);
ok((await call(ownerJ, 'POST', '/api/members', { email: mateEmail, role: 'member' })).status === 409, 'adding the same member twice is refused');
ok((await call(ownerJ, 'POST', '/api/members', { email: 'nobody_' + ts + '@example.com' })).status === 404, 'unknown email is refused');
let members = (await call(ownerJ, 'GET', '/api/members')).data.members;
ok(members.length === 2 && members[0].role === 'owner', 'member list shows owner and member', members);

// the invited user sees the shared space and can switch into it
let mateSpaces = (await call(mateJ, 'GET', '/api/spaces')).data.spaces;
ok(mateSpaces.length === 2 && mateSpaces.some((s) => s.id === famId && s.role === 'member'), 'invited user sees the shared space', mateSpaces);
ok((await call(mateJ, 'POST', '/api/spaces/' + famId + '/switch', {})).status === 200, 'invited user can switch into it');

// shared data: owner posts income, the member sees the same balance in that space
const walletFam = accs[0].id;
const cats = (await call(ownerJ, 'GET', '/api/categories')).data.categories;
const salary = cats.find((c) => c.name_en === 'Salary');
await call(ownerJ, 'POST', '/api/entries', { type: 'income', amount: '1000', account_id: walletFam, category_id: salary.id, description: 'family income' }, { 'Idempotency-Key': 'p4-i-' + ts });
const mateSum = (await call(mateJ, 'GET', '/api/summary')).data;
ok(mateSum.total_balance === 100000, 'member sees the shared balance', mateSum.total_balance);
const mateEntries = (await call(mateJ, 'GET', '/api/entries')).data.entries;
ok(mateEntries.length === 1 && mateEntries[0].description === 'family income', 'member sees the shared entry', mateEntries.length);

// a member cannot manage members, and a stranger sees nothing
ok((await call(mateJ, 'POST', '/api/members', { email: 'x' + ts + '@example.com' })).status === 403, 'plain member cannot add members');
ok((await call(strangerJ, 'POST', '/api/spaces/' + famId + '/switch', {})).status === 404, 'stranger cannot switch into the space');
ok((await call(strangerJ, 'GET', '/api/spaces')).data.spaces.length === 1, 'stranger sees only their own space');

// owner's personal space stayed empty and separate
await call(ownerJ, 'POST', '/api/spaces/' + personalId + '/switch', {});
ok((await call(ownerJ, 'GET', '/api/summary')).data.total_balance === 0, 'personal space unaffected by the family space');
await call(ownerJ, 'POST', '/api/spaces/' + famId + '/switch', {});

// viewer is read-only
const mateId = add.data.user_id;
const toViewer = await call(ownerJ, 'PATCH', '/api/members/' + mateId, { role: 'viewer' });
ok(toViewer.status === 200 && toViewer.data.role === 'viewer', 'role changed to viewer', toViewer.data);
const viewerWrite = await call(mateJ, 'POST', '/api/entries', { type: 'expense', amount: '10', account_id: walletFam }, { 'Idempotency-Key': 'p4-v-' + ts });
ok(viewerWrite.status === 403 && viewerWrite.data.error === 'read_only', 'viewer cannot post an entry', viewerWrite);
ok((await call(mateJ, 'GET', '/api/summary')).status === 200, 'viewer can still read');
ok((await call(mateJ, 'GET', '/api/export/backup.json')).status === 200, 'viewer can still export their view');
const promote = await call(ownerJ, 'PATCH', '/api/members/' + mateId, { role: 'admin' });
ok(promote.status === 200, 'role changed to admin');
ok((await call(mateJ, 'POST', '/api/members', { email: 'nobody2_' + ts + '@example.com' })).status === 404, 'admin can manage members (reaches the email check)');

// owner protections
ok((await call(ownerJ, 'PATCH', '/api/members/' + members[0].user_id, { role: 'member' })).status === 403, 'owner role cannot be changed');
ok((await call(ownerJ, 'DELETE', '/api/members/' + members[0].user_id)).status === 403, 'owner cannot be removed');

// removing the member cuts access
ok((await call(ownerJ, 'DELETE', '/api/members/' + mateId)).status === 200, 'member removed');
ok((await call(mateJ, 'POST', '/api/spaces/' + famId + '/switch', {})).status === 404, 'removed member can no longer enter the space');
ok((await call(mateJ, 'GET', '/api/spaces')).data.spaces.length === 1, 'removed member sees only their own space again');

// email edit
ok((await call(ownerJ, 'PATCH', '/api/me', { email: 'not-an-email' })).status === 400, 'invalid email rejected');
ok((await call(ownerJ, 'PATCH', '/api/me', { email: mateEmail })).status === 409, 'email already used by someone else is rejected');
const newEmail = 'test_p4o2_' + ts + '@example.com';
const edited = await call(ownerJ, 'PATCH', '/api/me', { email: newEmail });
ok(edited.status === 200 && edited.data.user.email === newEmail, 'email changed', edited.data);
const j2 = jar();
const relog = await call(j2, 'POST', '/api/auth/login', { email: newEmail, password: 'Passw0rd!123' });
ok(relog.status === 200, 'can sign in with the new email');
ok((await call(jar(), 'POST', '/api/auth/login', { email: ownerEmail, password: 'Passw0rd!123' })).status === 401, 'old email no longer signs in');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
if (fail) process.exit(1);
