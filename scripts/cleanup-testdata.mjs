// Removes automated test accounts and everything they created from the live database.
// Usage: TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... node scripts/cleanup-testdata.mjs [--apply]
const url = (process.env.TURSO_DATABASE_URL || '').replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '');
const token = process.env.TURSO_AUTH_TOKEN || '';
const apply = process.argv.includes('--apply');
if (!url || !token) { console.error('missing TURSO_DATABASE_URL / TURSO_AUTH_TOKEN'); process.exit(1); }

async function q(sql, args = []) {
  const body = {
    requests: [
      { type: 'execute', stmt: { sql, args: args.map((v) => (v === null || v === undefined ? { type: 'null' } : { type: 'text', value: String(v) })) } },
      { type: 'close' },
    ],
  };
  const res = await fetch(url + '/v2/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await res.json();
  const r = j.results && j.results[0];
  if (!r || r.type === 'error') throw new Error(JSON.stringify(r && r.error));
  const out = r.response.result;
  const cols = (out.cols || []).map((c) => c.name);
  return (out.rows || []).map((row) => {
    const o = {};
    row.forEach((c, i) => { o[cols[i]] = c.type === 'null' ? null : (c.type === 'integer' || c.type === 'float' ? Number(c.value) : c.value); });
    return o;
  });
}

const users = await q("SELECT id, email FROM fin_users WHERE email LIKE 'test\\_%@example.com' ESCAPE '\\'");
console.log('test users found:', users.length, users.map((u) => u.email).join(', '));
if (!users.length) process.exit(0);
const spaceRows = await q(`SELECT id FROM fin_spaces WHERE owner_user_id IN (${users.map(() => '?').join(',')})`, users.map((u) => u.id));
const spaces = spaceRows.map((r) => r.id);
console.log('spaces:', spaces.length);

const spaceTables = ['fin_journal_lines', 'fin_journal_entries', 'fin_goal_contribs', 'fin_installments', 'fin_budgets', 'fin_goals', 'fin_debts', 'fin_subs', 'fin_categories', 'fin_accounts', 'fin_members', 'fin_statements', 'fin_import_rules', 'fin_sms_messages', 'fin_ingest_log', 'fin_devices'];
const plan = [];
for (const t of spaceTables) {
  const n = await q(`SELECT COUNT(*) AS n FROM ${t} WHERE space_id IN (${spaces.map(() => '?').join(',')})`, spaces);
  plan.push([t, n[0].n]);
}
plan.push(['fin_sessions', (await q(`SELECT COUNT(*) AS n FROM fin_sessions WHERE user_id IN (${users.map(() => '?').join(',')})`, users.map((u) => u.id)))[0].n]);
plan.push(['fin_users', users.length]);
plan.forEach(([t, n]) => console.log('  delete from', t, ':', n));

if (!apply) { console.log('\ndry run only, pass --apply to delete'); process.exit(0); }

for (const t of spaceTables) {
  await q(`DELETE FROM ${t} WHERE space_id IN (${spaces.map(() => '?').join(',')})`, spaces);
}
await q(`DELETE FROM fin_spaces WHERE id IN (${spaces.map(() => '?').join(',')})`, spaces);
await q(`DELETE FROM fin_sessions WHERE user_id IN (${users.map(() => '?').join(',')})`, users.map((u) => u.id));
await q(`DELETE FROM fin_users WHERE id IN (${users.map(() => '?').join(',')})`, users.map((u) => u.id));

// sweep rows left behind by deleted test spaces (any table still holding an orphaned space)
for (const t of spaceTables) {
  await q(`DELETE FROM ${t} WHERE space_id NOT IN (SELECT space_id FROM fin_members)`);
}
const left = await q("SELECT COUNT(*) AS n FROM fin_users");
console.log('\nremaining users:', left[0].n);
const leftE = await q('SELECT COUNT(*) AS n FROM fin_journal_entries');
console.log('remaining journal entries:', leftE[0].n);
