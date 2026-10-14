import express from 'express';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../auth.js';
import { DEPARTMENTS, NEEDS } from '../config.js';
import { ApiError } from '../errors.js';
import { REG_NO, bearerToken, requireRole } from '../middleware.js';
import { DuplicateError } from '../repos.js';
import { publicDocument } from './documents.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[6-9]\d{9}$/;
const PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

// Validates the editable profile fields; `partial` allows any subset (for updates).
function validateProfile(body, { partial = false } = {}) {
  const fields = {};
  const out = {};
  const has = (k) => !partial || body[k] !== undefined;

  if (has('phone')) {
    if (!PHONE.test(str(body.phone))) fields.phone = 'Enter a valid 10-digit Indian mobile number.';
    else out.phone = str(body.phone);
  }
  if (has('department')) {
    if (!DEPARTMENTS.includes(body.department)) fields.department = 'Select a valid department.';
    else out.department = body.department;
  }
  if (has('year')) {
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 1 || year > 4) fields.year = 'Year must be 1–4.';
    else out.year = year;
  }
  if (has('cgpa')) {
    const cgpa = Number(body.cgpa);
    if (body.cgpa === '' || body.cgpa === null || !Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10) fields.cgpa = 'CGPA must be between 0 and 10.';
    else out.cgpa = Math.round(cgpa * 100) / 100;
  }
  if (partial && body.needs !== undefined) {
    if (!Array.isArray(body.needs) || body.needs.some((n) => !NEEDS.includes(n))) fields.needs = `Needs must be any of: ${NEEDS.join(', ')}.`;
    else out.needs = [...new Set(body.needs)];
  }
  return { fields, out };
}

function validationError(fields) {
  return new ApiError(400, 'VALIDATION_ERROR', Object.values(fields)[0], { fields });
}

export function studentsRouter({ repos, sessionTtlMs, limiter }) {
  const router = express.Router();
  const json = express.json({ limit: '10kb' });
  const requireStudent = requireRole(repos.sessions, 'student');
  const requireAdmin = requireRole(repos.sessions, 'admin');

  // Loads documents for the given students in one query, grouped by register number.
  const docsByRegNo = async (students) => {
    const all = await repos.documents.list({ regNos: students.map((s) => s.regNo) });
    const map = Object.fromEntries(students.map((s) => [s.regNo, []]));
    for (const d of all) map[d.regNo]?.push(d);
    return map;
  };

  // What the student (and the admin) can see.
  const privateView = (s, docs) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    email: s.email,
    phone: s.phone,
    regNo: s.regNo,
    department: s.department,
    year: s.year,
    cgpa: s.cgpa,
    needs: s.needs ?? [],
    joinedAt: s.createdAt?.toISOString?.().slice(0, 10) ?? s.joinedAt,
    documents: docs.map(publicDocument),
  });

  // What sponsors can see: no contact details, no document details — only each document's status.
  const directoryView = (s, docs) => ({
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    regNo: s.regNo,
    department: s.department,
    year: s.year,
    cgpa: s.cgpa,
    needs: s.needs ?? [],
    documents: docs.map((d) => ({ type: d.type, status: d.status })),
  });

  const ownView = async (s) => privateView(s, (await docsByRegNo([s]))[s.regNo]);

  const startSession = async (student) => ({
    ...(await repos.sessions.create({ role: 'student', studentId: student.id }, sessionTtlMs)),
    student: await ownView(student),
  });

  // ── Account ───────────────────────────────────────────────────────────

  router.post('/students/register', json, async (req, res) => {
    const body = req.body ?? {};
    const { fields, out } = validateProfile(body);
    const name = str(body.fullName).replace(/\s+/g, ' ');
    const email = str(body.email).toLowerCase();
    const regNo = str(body.regNo).toUpperCase();
    if (name.length < 3 || name.length > 80) fields.fullName = 'Enter your full name.';
    if (!EMAIL.test(email) || email.length > 120) fields.email = 'Enter a valid email address.';
    if (!REG_NO.test(regNo)) fields.regNo = 'Register number must be 6–15 letters or digits.';
    if (typeof body.password !== 'string' || !PASSWORD.test(body.password)) {
      fields.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (Object.keys(fields).length) throw validationError(fields);

    const [firstName, ...rest] = name.split(' ');
    try {
      const student = await repos.students.create({
        firstName,
        lastName: rest.join(' '),
        email,
        regNo,
        ...out,
        needs: [],
        passwordHash: hashPassword(body.password),
        createdAt: new Date(),
      });
      res.status(201).json({ ok: true, ...(await startSession(student)) });
    } catch (err) {
      if (!(err instanceof DuplicateError)) throw err;
      throw err.field === 'regNo'
        ? new ApiError(409, 'REG_NO_TAKEN', 'A student with this register number is already registered.', { fields: { regNo: 'Already registered.' } })
        : new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists. Try logging in instead.', { fields: { email: 'Already registered.' } });
    }
  });

  router.post('/students/login', json, async (req, res) => {
    const email = str(req.body?.email).toLowerCase();
    const password = req.body?.password;
    if (!email || typeof password !== 'string' || !password) {
      throw new ApiError(400, 'MISSING_CREDENTIALS', 'Email and password are required.');
    }
    const key = `student:${req.ip}:${email}`;
    if (limiter.isBlocked(key)) {
      throw new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many failed login attempts. Try again in 15 minutes.');
    }
    const student = await repos.students.findByEmail(email);
    const ok = verifyPassword(password, student?.passwordHash ?? DUMMY_HASH) && !!student;
    if (!ok) {
      limiter.fail(key);
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
    }
    limiter.reset(key);
    res.json({ ok: true, ...(await startSession(student)) });
  });

  router.post('/students/logout', async (req, res) => {
    const token = bearerToken(req);
    if (token) await repos.sessions.revoke(token);
    res.json({ ok: true });
  });

  // ── Own profile ───────────────────────────────────────────────────────

  router.get('/students/me', requireStudent, async (req, res) => {
    const student = await repos.students.findById(req.session.studentId);
    if (!student) throw new ApiError(404, 'STUDENT_NOT_FOUND', 'Your student account no longer exists.');
    res.json({ ok: true, student: await ownView(student) });
  });

  router.patch('/students/me', requireStudent, json, async (req, res) => {
    const { fields, out } = validateProfile(req.body ?? {}, { partial: true });
    if (Object.keys(fields).length) throw validationError(fields);
    if (!Object.keys(out).length) throw new ApiError(400, 'NOTHING_TO_UPDATE', 'Send at least one of: phone, department, year, cgpa, needs.');
    const student = await repos.students.update(req.session.studentId, { ...out, updatedAt: new Date() });
    if (!student) throw new ApiError(404, 'STUDENT_NOT_FOUND', 'Your student account no longer exists.');
    res.json({ ok: true, student: await ownView(student) });
  });

  // ── Directory (sponsors) and admin view ───────────────────────────────

  router.get('/students', async (req, res) => {
    const students = await repos.students.list();
    const docs = await docsByRegNo(students);
    res.json({ ok: true, students: students.map((s) => directoryView(s, docs[s.regNo])) });
  });

  router.get('/admin/students', requireAdmin, async (req, res) => {
    const students = await repos.students.list();
    const docs = await docsByRegNo(students);
    res.json({ ok: true, students: students.map((s) => privateView(s, docs[s.regNo])) });
  });

  return router;
}
