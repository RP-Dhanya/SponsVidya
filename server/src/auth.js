import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// Password hashes look like: scrypt$<saltHex>$<hashHex>
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored).split('$');
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(String(password), Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

// Used when an email isn't found, so a failed login takes the same time either way.
export const DUMMY_HASH = hashPassword(randomBytes(16).toString('hex'));

// Blocks a key (IP, or IP + email) after too many failed logins in a time window.
export function createLoginLimiter({ maxAttempts = 5, windowMs = 15 * 60 * 1000 } = {}) {
  const failures = new Map();
  const recent = (key) => (failures.get(key) ?? []).filter((t) => t > Date.now() - windowMs);
  return {
    isBlocked: (key) => recent(key).length >= maxAttempts,
    fail: (key) => failures.set(key, [...recent(key), Date.now()]),
    reset: (key) => failures.delete(key),
  };
}
