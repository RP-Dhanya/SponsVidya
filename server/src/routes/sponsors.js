import express from 'express';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../auth.js';
import { ApiError } from '../errors.js';
import { bearerToken, requireRole } from '../middleware.js';
import { DuplicateError } from '../repos.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[6-9]\d{9}$/;
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

function validateProfile(body, { partial = false } = {}) {
  const fields = {};
  const out = {};
  const has = (k) => !partial || body[k] !== undefined;

  if (has('name')) {
    const name = str(body.name).replace(/\s+/g, ' ');
    if (name.length < 3 || name.length > 80) fields.name = 'Enter your full name.';
    else out.name = name;
  }
  if (has('institution')) {
    const institution = str(body.institution).replace(/\s+/g, ' ');
    if (institution.length < 2 || institution.length > 120) fields.institution = 'Institution name is required.';
    else out.institution = institution;
  }
  if (has('phone')) {
    const phone = str(body.phone);
    if (!PHONE.test(phone)) fields.phone = 'Enter a valid 10-digit Indian mobile number.';
    else out.phone = phone;
  }
  return { fields, out };
}

function validationError(fields) {
  return new ApiError(400, 'VALIDATION_ERROR', Object.values(fields)[0], { fields });
}

export const publicSponsor = (s) => ({
  id: s.id,
  name: s.name,
  institution: s.institution,
  email: s.email,
  phone: s.phone,
  joinedAt: s.createdAt?.toISOString?.().slice(0, 10) ?? s.joinedAt,
});

export function sponsorsRouter({ repos, sessionTtlMs, limiter }) {
  const router = express.Router();
  const json = express.json({ limit: '10kb' });
  const requireSponsor = requireRole(repos.sessions, 'sponsor');
  const requireAdmin = requireRole(repos.sessions, 'admin');

  const startSession = async (sponsor) => ({
    ...(await repos.sessions.create({ role: 'sponsor', sponsorId: sponsor.id }, sessionTtlMs)),
    sponsor: publicSponsor(sponsor),
  });

  // ── Account ───────────────────────────────────────────────────────────

  router.post('/sponsors/register', json, async (req, res) => {
    const body = req.body ?? {};
    const { fields, out } = validateProfile({
      name: body.fullName ?? body.name,
      institution: body.institution,
      phone: body.phone,
    });
    if (fields.name) {
      fields.fullName = fields.name;
      delete fields.name;
    }
    const email = str(body.email).toLowerCase();
    if (!EMAIL.test(email) || email.length > 120) fields.email = 'Enter a valid email address.';
    if (typeof body.password !== 'string' || !PASSWORD.test(body.password)) {
      fields.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (Object.keys(fields).length) throw validationError(fields);

    try {
      const sponsor = await repos.sponsors.create({
        name: out.name,
        institution: out.institution,
        email,
        phone: out.phone,
        passwordHash: hashPassword(body.password),
        createdAt: new Date(),
      });
      res.status(201).json({ ok: true, ...(await startSession(sponsor)) });
    } catch (err) {
      if (!(err instanceof DuplicateError)) throw err;
      throw new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try logging in instead.', {
        fields: { email: 'Already registered.' },
      });
    }
  });

  router.post('/sponsors/login', json, async (req, res) => {
    const email = str(req.body?.email).toLowerCase();
    const password = req.body?.password;
    if (!email || typeof password !== 'string' || !password) {
      throw new ApiError(400, 'MISSING_CREDENTIALS', 'Email and password are required.');
    }
    const key = `sponsor:${req.ip}:${email}`;
    if (limiter.isBlocked(key)) {
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed login attempts. Try again in 15 minutes.');
    }
    const sponsor = await repos.sponsors.findByEmail(email);
    const ok = verifyPassword(password, sponsor?.passwordHash ?? DUMMY_HASH) && !!sponsor;
    if (!ok) {
      limiter.fail(key);
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
    }
    limiter.reset(key);
    res.json({ ok: true, ...(await startSession(sponsor)) });
  });

  router.post('/sponsors/logout', async (req, res) => {
    const token = bearerToken(req);
    if (token) await repos.sessions.revoke(token);
    res.json({ ok: true });
  });

  // ── Own profile ───────────────────────────────────────────────────────

  router.get('/sponsors/me', requireSponsor, async (req, res) => {
    const sponsor = await repos.sponsors.findById(req.session.sponsorId);
    if (!sponsor) throw new ApiError(404, 'SPONSOR_NOT_FOUND', 'Your sponsor account no longer exists.');
    res.json({ ok: true, sponsor: publicSponsor(sponsor) });
  });

  router.patch('/sponsors/me', requireSponsor, json, async (req, res) => {
    const { fields, out } = validateProfile(req.body ?? {}, { partial: true });
    if (Object.keys(fields).length) throw validationError(fields);
    if (!Object.keys(out).length) throw new ApiError(400, 'NOTHING_TO_UPDATE', 'Send at least one of: name, institution, phone.');
    const sponsor = await repos.sponsors.update(req.session.sponsorId, { ...out, updatedAt: new Date() });
    if (!sponsor) throw new ApiError(404, 'SPONSOR_NOT_FOUND', 'Your sponsor account no longer exists.');
    res.json({ ok: true, sponsor: publicSponsor(sponsor) });
  });

  // ── Admin view ────────────────────────────────────────────────────────

  router.get('/admin/sponsors', requireAdmin, async (req, res) => {
    const sponsors = await repos.sponsors.list();
    res.json({ ok: true, sponsors: sponsors.map(publicSponsor) });
  });

  return router;
}
