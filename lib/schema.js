'use strict';
// Double-entry ledger schema. Amounts are integer minor units. No floats anywhere.
// fin_journal_entries = one accounting entry; fin_journal_lines = its debit/credit lines.
// An entry only counts once status = 'posted' and sum(debit) = sum(credit).

const DDL = [
  `CREATE TABLE IF NOT EXISTS fin_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    pass_hash TEXT NOT NULL,
    lang TEXT NOT NULL DEFAULT 'ar',
    currency TEXT NOT NULL DEFAULT 'SAR',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_spaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'personal',
    owner_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_members (
    space_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    created_at TEXT NOT NULL,
    PRIMARY KEY (space_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS fin_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    space_id TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS fin_accounts (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'cash',
    system INTEGER NOT NULL DEFAULT 0,
    idem TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS fin_acct_idem ON fin_accounts (space_id, idem)`,
  `CREATE TABLE IF NOT EXISTS fin_categories (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    kind TEXT NOT NULL,
    color TEXT,
    icon TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_journal_entries (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    type TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    description TEXT,
    category_id TEXT,
    note TEXT,
    total INTEGER NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'SAR',
    status TEXT NOT NULL DEFAULT 'draft',
    reverses_id TEXT,
    reversed_by_id TEXT,
    idem TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS fin_entry_idem ON fin_journal_entries (space_id, idem)`,
  `CREATE INDEX IF NOT EXISTS fin_entry_date ON fin_journal_entries (space_id, entry_date)`,
  `CREATE TABLE IF NOT EXISTS fin_journal_lines (
    id TEXT PRIMARY KEY,
    entry_id TEXT NOT NULL,
    space_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    debit INTEGER NOT NULL DEFAULT 0,
    credit INTEGER NOT NULL DEFAULT 0,
    memo TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS fin_lines_acc ON fin_journal_lines (space_id, account_id)`,
  `CREATE INDEX IF NOT EXISTS fin_lines_entry ON fin_journal_lines (entry_id)`,
  `CREATE TABLE IF NOT EXISTS fin_budgets (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    idem TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS fin_budget_cat ON fin_budgets (space_id, category_id)`,
  `CREATE TABLE IF NOT EXISTS fin_debts (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    direction TEXT NOT NULL,
    party TEXT NOT NULL,
    total INTEGER NOT NULL,
    note TEXT,
    start_date TEXT NOT NULL,
    account_id TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    idem TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_installments (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    debt_id TEXT NOT NULL,
    seq INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    paid_entry_id TEXT,
    paid_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS fin_inst_debt ON fin_installments (space_id, debt_id)`,
  `CREATE TABLE IF NOT EXISTS fin_goals (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    target INTEGER NOT NULL,
    target_date TEXT,
    account_id TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    idem TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_goal_contribs (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    goal_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    entry_id TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_statements (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    account_id TEXT,
    fingerprint TEXT,
    row_count INTEGER NOT NULL DEFAULT 0,
    imported_count INTEGER NOT NULL DEFAULT 0,
    total_debit INTEGER NOT NULL DEFAULT 0,
    total_credit INTEGER NOT NULL DEFAULT 0,
    payload_enc TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS fin_stmt_space ON fin_statements (space_id, fingerprint)`,
  `CREATE TABLE IF NOT EXISTS fin_devices (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    last_seen TEXT,
    revoked INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS fin_device_token ON fin_devices (token_hash)`,
  `CREATE TABLE IF NOT EXISTS fin_sms_messages (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    device_id TEXT,
    msg_key TEXT NOT NULL,
    sender TEXT,
    received_at TEXT,
    parsed INTEGER NOT NULL DEFAULT 0,
    kind TEXT,
    amount INTEGER,
    merchant TEXT,
    last4 TEXT,
    entry_id TEXT,
    status TEXT NOT NULL DEFAULT 'posted',
    note TEXT,
    preview TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS fin_sms_key ON fin_sms_messages (space_id, msg_key)`,
  `CREATE TABLE IF NOT EXISTS fin_ingest_log (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    device_id TEXT,
    body_json TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS fin_import_rules (
    space_id TEXT NOT NULL,
    keyword TEXT NOT NULL,
    category_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (space_id, keyword)
  )`,
  `CREATE TABLE IF NOT EXISTS fin_subs (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    name TEXT NOT NULL,
    amount INTEGER NOT NULL,
    cycle TEXT NOT NULL DEFAULT 'monthly',
    next_due TEXT NOT NULL,
    category_id TEXT,
    account_id TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    last_paid_at TEXT,
    last_entry_id TEXT,
    idem TEXT,
    created_at TEXT NOT NULL
  )`,
];

const DEFAULT_CATEGORIES = [
  ['طعام وشراب', 'Food & Dining', 'expense', '#E0A458', 'utensils'],
  ['مواصلات', 'Transport', 'expense', '#6FA8DC', 'car'],
  ['سكن', 'Housing', 'expense', '#B48EAD', 'home'],
  ['فواتير وخدمات', 'Bills & Utilities', 'expense', '#8FBC8F', 'bolt'],
  ['صحة', 'Health', 'expense', '#E06C75', 'heart'],
  ['تعليم', 'Education', 'expense', '#C9A24B', 'book'],
  ['تسوق', 'Shopping', 'expense', '#D19A66', 'bag'],
  ['ترفيه', 'Entertainment', 'expense', '#56B6C2', 'play'],
  ['اتصالات', 'Telecom', 'expense', '#7F9CF5', 'phone'],
  ['صدقة وتبرعات', 'Charity', 'expense', '#9ECE6A', 'gift'],
  ['أخرى', 'Other', 'expense', '#8C8F98', 'dots'],
  ['راتب', 'Salary', 'income', '#3FB27F', 'wallet'],
  ['عمل حر', 'Freelance', 'income', '#4FC1A6', 'briefcase'],
  ['استثمار', 'Investment', 'income', '#C9A24B', 'chart'],
  ['هدايا', 'Gifts', 'income', '#B48EAD', 'gift'],
  ['دخل آخر', 'Other Income', 'income', '#8C8F98', 'dots'],
];

const ACCOUNT_TYPES = ['cash', 'bank', 'wallet', 'savings', 'other'];

// currency -> decimal places (minor units exponent)
const CURRENCY_DECIMALS = {
  SAR: 2, AED: 2, EGP: 2, KWD: 3, BHD: 3, OMR: 3, QAR: 2, JOD: 3,
  USD: 2, EUR: 2, GBP: 2, TRY: 2, INR: 2, PKR: 2, MAD: 2, TND: 3,
};

module.exports = { DDL, DEFAULT_CATEGORIES, ACCOUNT_TYPES, CURRENCY_DECIMALS };
