'use strict';
// Tiny database layer with two drivers:
//  - Turso (libSQL) over the HTTP pipeline API, used in production (persistent)
//  - node:sqlite local file, used for local development and tests
// Both expose the same async interface: q(sql, args) -> { rows: [objects] }

const path = require('node:path');
const fs = require('node:fs');

function encArg(v) {
  if (v === null || v === undefined) return { type: 'null' };
  if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error('invalid number argument');
    return Number.isInteger(v)
      ? { type: 'integer', value: String(v) }
      : { type: 'float', value: v };
  }
  return { type: 'text', value: String(v) };
}

function decCell(c) {
  if (!c || c.type === 'null') return null;
  if (c.type === 'integer' || c.type === 'float') return Number(c.value);
  if (c.type === 'blob') return c.base64;
  return c.value;
}

function tursoDriver(url, token) {
  const base = url.replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '');
  async function q(sql, args = []) {
    const body = {
      requests: [
        { type: 'execute', stmt: { sql, args: args.map(encArg) } },
        { type: 'close' },
      ],
    };
    const res = await fetch(base + '/v2/pipeline', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) throw new Error('db http ' + res.status + ': ' + text.slice(0, 300));
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      throw new Error('db bad json: ' + text.slice(0, 200));
    }
    const r = j.results && j.results[0];
    if (!r) throw new Error('db empty result');
    if (r.type === 'error') throw new Error('db error: ' + JSON.stringify(r.error).slice(0, 400));
    const out = (r.response && r.response.result) || { cols: [], rows: [] };
    const cols = (out.cols || []).map((c) => c.name);
    const rows = (out.rows || []).map((row) => {
      const o = {};
      row.forEach((cell, i) => {
        o[cols[i]] = decCell(cell);
      });
      return o;
    });
    return { rows, cols, changes: out.affected_row_count || 0 };
  }
  return { kind: 'turso', persistent: true, q };
}

function sqliteDriver(file) {
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  function norm(args) {
    return args.map((v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === 'boolean') return v ? 1 : 0;
      return v;
    });
  }
  async function q(sql, args = []) {
    const stmt = db.prepare(sql);
    const trimmed = sql.trim().slice(0, 6).toUpperCase();
    if (trimmed === 'SELECT' || trimmed === 'WITH') {
      const rows = stmt.all(...norm(args));
      return { rows, cols: rows.length ? Object.keys(rows[0]) : [], changes: 0 };
    }
    const info = stmt.run(...norm(args));
    return { rows: [], cols: [], changes: Number(info.changes || 0) };
  }
  async function exec(script) {
    db.exec(script);
  }
  return { kind: 'sqlite', persistent: false, q, exec };
}

function createDb({ url, token, localPath }) {
  if (url && token) return tursoDriver(url, token);
  return sqliteDriver(localPath || path.join(__dirname, '..', 'data', 'fin.db'));
}

module.exports = { createDb };
