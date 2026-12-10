'use strict';
const crypto = require('node:crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return 'scrypt$' + salt + '$' + hash;
}

function verifyPassword(password, stored) {
  try {
    const [alg, salt, hash] = String(stored || '').split('$');
    if (alg !== 'scrypt' || !salt || !hash) return false;
    const calc = crypto.scryptSync(String(password), salt, 64, { N: 16384, r: 8, p: 1 });
    const known = Buffer.from(hash, 'hex');
    if (known.length !== calc.length) return false;
    return crypto.timingSafeEqual(known, calc);
  } catch {
    return false;
  }
}

function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function newId(prefix) {
  // Sortable, collision-resistant, no dependency on uuid.
  const t = Date.now().toString(36);
  const r = crypto.randomBytes(8).toString('hex');
  return (prefix || 'id') + '_' + t + r;
}

module.exports = { hashPassword, verifyPassword, newToken, hashToken, newId };
