# Money OS — Personal Finance OS (phase 1)

Double-entry personal finance web app. Node 22, no runtime dependencies.

## Run locally
```
PORT=10000 DB_PATH=./data/fin.db node server.js
```
Without TURSO_DATABASE_URL/TURSO_AUTH_TOKEN the app uses a local SQLite file (dev only).
In production it uses Turso (libSQL over HTTPS), so data survives redeploys.

## Tests
```
BASE_URL=http://localhost:10000 node test/acceptance.mjs
```

## Accounting rules enforced
- Every entry posts as draft -> lines -> verified against the ledger -> posted. A draft never moves a balance.
- sum(debit) = sum(credit) per entry, integer minor units only.
- Posted entries are immutable: corrections are counter-entries linked by reverses_id/reversed_by_id.
- Every financial write carries an idempotency key, unique per space.
- Balances are computed server-side from posted journal lines only.
- Transfers move money between accounts and are excluded from income/expense.
- All reads/writes are scoped by space membership.
