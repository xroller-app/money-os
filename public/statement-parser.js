/* Rajhi statement parser (runs in the browser; no data leaves the page).
 * Input: per-page text items from pdf.js ({x, y, str}).
 * Output: [{ date: 'YYYY-MM-DD', description, amount, balance, kind }] where kind is
 * inferred from the balance chain, never from guessing. */
(function (root) {
  'use strict';

  const BIDI = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;
  const AMT = /^-?[\d,]+\.\d{1,2}$/;
  const DATE = /^(\d{1,2}|\d{4})\/(\d{1,2})\/(\d{2}|\d{4})$/;
  const HEADER = /الرصيد|دائن|مدين|تفاصيل العملية|التاريخ|رصيد|^(\s*)(balance|debit|credit|details|date|description)\b/i;

  function clean(t) {
    return String(t == null ? '' : t)
      .normalize('NFKC')
      .replace(BIDI, '')
      .replace(/\s*(SAR|ر\.?س\.?|ريال)\s*$/i, '')
      .trim();
  }

  function isoDate(tok) {
    const p = String(tok).split('/');
    if (p.length !== 3) return null;
    const [a, b, c] = p;
    if (a.length === 4) return a + '-' + String(b).padStart(2, '0') + '-' + String(c).padStart(2, '0');
    const year = c.length === 2 ? '20' + c : c;
    return year + '-' + String(b).padStart(2, '0') + '-' + String(a).padStart(2, '0');
  }

  function groupRows(items) {
    const byY = new Map();
    items.forEach((it) => {
      if (!it.str || !String(it.str).trim()) return;
      const key = Math.round(it.y / 3) * 3;
      if (!byY.has(key)) byY.set(key, []);
      byY.get(key).push({ x: it.x, s: clean(it.str) });
    });
    return [...byY.entries()]
      .sort((a, b) => b[0] - a[0])
      .map(([y, its]) => ({ y, items: its.sort((a, b) => a.x - b.x) }));
  }

  function findColumns(rows) {
    for (const r of rows) {
      const find = (pred) => { const it = r.items.find(pred); return it ? it.x : null; };
      const bal = find((i) => i.s.includes('الرصيد') || /^balance$/i.test(i.s));
      const deb = find((i) => i.s.includes('مدين') || /^debit$/i.test(i.s));
      const cre = find((i) => i.s.includes('دائن') || /^credit$/i.test(i.s));
      if (bal !== null && deb !== null) return { balance: bal, credit: cre === null ? bal + 95 : cre, debit: deb };
    }
    return null;
  }

  // rows: array of per-page row arrays (from groupRows)
  function parse(pages) {
    const out = [];
    let columns = null;
    pages.forEach((rows) => {
      if (!columns) columns = findColumns(rows);
      const cols = columns || { balance: 71, credit: 167, debit: 255 };
      const anchors = [];
      rows.forEach((r) => {
        const nums = r.items.filter((i) => AMT.test(i.s));
        const dateTok = r.items.find((i) => DATE.test(i.s));
        if (nums.length >= 2 && dateTok) anchors.push({ row: r, nums, dateTok });
      });
      anchors.forEach((a) => {
        const pick = (x) => {
          let best = null, bestD = 1e9;
          a.nums.forEach((n) => { const d = Math.abs(n.x - x); if (d < bestD) { bestD = d; best = n; } });
          return bestD <= 60 && best ? best.s : null;
        };
        const balance = pick(cols.balance);
        const credit = pick(cols.credit);
        const debit = pick(cols.debit);
        const inline = a.row.items
          .filter((i) => !AMT.test(i.s) && !DATE.test(i.s) && !/^SAR$/i.test(i.s) && !/^[\d,]+$/.test(i.s))
          .map((i) => i.s).join(' ')
          .replace(/\s+/g, ' ').trim();
        out.push({
          date: isoDate(a.dateTok.s),
          description: HEADER.test(inline) ? '' : inline,
          balance, credit, debit,
          y: a.row.y,
        });
      });
      // description lines sit above and below the amount row; attach to the nearest one
      rows.forEach((r) => {
        if (r.items.some((i) => AMT.test(i.s))) return;
        const joined = r.items.map((i) => i.s).join(' ');
        if (!joined || HEADER.test(joined)) return;
        const words = r.items.filter((i) => !/^SAR$/i.test(i.s) && !/^[\d,]+$/.test(i.s)).map((i) => i.s);
        if (!words.length) return;
        let best = -1, bestD = 1e9;
        anchors.forEach((a, idx) => { const d = Math.abs(a.row.y - r.y); if (d < bestD) { bestD = d; best = idx; } });
        if (best < 0 || bestD > 45) return;
        const start = out.length - anchors.length;
        const target = out[start + best];
        if (!target) return;
        const text = words.join(' ').replace(/\s+/g, ' ').trim();
        if (text) target.description = (target.description ? target.description + ' ' : '') + text;
      });
    });

    // money + direction: integers in halalas, sign from the balance chain
    const toMinor = (v) => {
      if (v === null || v === undefined || v === '') return 0;
      const n = Number(String(v).replace(/,/g, ''));
      return Number.isFinite(n) ? Math.round(n * 100) : 0;
    };
    let prev = null;
    return out.map((r) => {
      const bal = r.balance === null ? null : toMinor(r.balance);
      const credit = toMinor(r.credit);
      const debit = toMinor(r.debit);
      let kind;
      let mismatch = false;
      if (credit > 0 && debit === 0) kind = 'credit';
      else if (debit > 0 && credit === 0) kind = 'debit';
      else if (credit > 0 && debit > 0) {
        // some layouts print both columns; the balance chain decides
        if (prev !== null && bal !== null) kind = bal - prev > 0 ? 'credit' : 'debit';
        else kind = 'debit';
        mismatch = true;
      } else kind = 'debit';
      const amount = kind === 'credit' ? credit : debit;
      if (prev !== null && bal !== null && Math.abs(prev + credit - debit - bal) > 1) mismatch = true;
      if (bal !== null) prev = bal;
      return {
        date: r.date,
        description: r.description.slice(0, 200),
        amount: String((amount / 100).toFixed(2)),
        balance: bal === null ? '' : (bal / 100).toFixed(2),
        kind,
        chain_ok: !mismatch,
      };
    });
  }

  const api = { parse, groupRows, clean, isoDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StatementParser = api;
})(typeof window !== 'undefined' ? window : globalThis);
