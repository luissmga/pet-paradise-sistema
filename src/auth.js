// Autenticación: contraseñas con scrypt + sal, sesiones con token aleatorio.
const crypto = require('node:crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored).split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

const sessions = new Map(); // token -> { usuario, rol, expira }

function createSession(usuario, rol) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { usuario, rol, expira: Date.now() + 8 * 60 * 60 * 1000 });
  return token;
}

function getSession(token) {
  const s = sessions.get(token);
  if (!s) return null;
  if (Date.now() > s.expira) { sessions.delete(token); return null; }
  return s;
}

function destroySession(token) { sessions.delete(token); }

module.exports = { hashPassword, verifyPassword, createSession, getSession, destroySession };
