'use strict';
// Money is stored as integer minor units (halalas, piasters, cents).
// parseAmount("1,234.50") -> 123450 ; parseAmount("12") -> 1200

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function parseAmount(input) {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;
  s = s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  s = s.replace(/[\s\u00a0,'’]/g, '');
  s = s.replace(/[^\d.\-]/g, '');
  if (!s || s === '-' || s === '.') return null;
  const neg = s.startsWith('-');
  if (neg) s = s.slice(1);
  const parts = s.split('.');
  if (parts.length > 2) return null;
  const whole = parts[0] || '0';
  let frac = parts[1] || '';
  if (frac.length > 2) frac = frac.slice(0, 2);
  frac = (frac + '00').slice(0, 2);
  const minor = Number(whole) * 100 + Number(frac);
  if (!Number.isFinite(minor) || !Number.isInteger(minor)) return null;
  return neg ? -minor : minor;
}

function fmtMinor(minor) {
  const n = Number(minor || 0) / 100;
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

module.exports = { parseAmount, fmtMinor };
