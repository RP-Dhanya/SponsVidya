import express from 'express';
import { verifyPassword } from '../auth.js';
import { ApiError } from '../errors.js';
import { bearerToken } from '../middleware.js';

export function adminAuthRouter({ adminUsername, adminPasswordHash, sessionTtlMs, repos, limiter }) {
  const router = express.Router();

  router.post('/admin/login', express.json({ limit: '2kb' }), async (req, res) => {
    if (!adminPasswordHash) {
      throw new ApiError(503, 'ADMIN_NOT_CONFIGURED', 'Admin login is not set up on the server (ADMIN_PASSWORD_HASH is missing in .env).');
    }
    const key = `admin:${req.ip}`;
    if (limiter.isBlocked(key)) {
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed login attempts. Try again in 15 minutes.');
    }
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
      throw new ApiError(400, 'MISSING_CREDENTIALS', 'Username and password are required.');
    }
    const ok = username.trim().toLowerCase() === adminUsername.toLowerCase() && verifyPassword(password, adminPasswordHash);
    if (!ok) {
      limiter.fail(key);
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect admin username or password.');
    }
    limiter.reset(key);
    res.json({ ok: true, ...(await repos.sessions.create({ role: 'admin' }, sessionTtlMs)) });
  });

  router.post('/admin/logout', async (req, res) => {
    const token = bearerToken(req);
    if (token) await repos.sessions.revoke(token);
    res.json({ ok: true });
  });

  return router;
}
