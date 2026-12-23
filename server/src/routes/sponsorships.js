import express from 'express';
import { DOC_TYPES, NEEDS } from '../config.js';
import { ApiError } from '../errors.js';
import { REG_NO, requireRole } from '../middleware.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[6-9]\d{9}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');
const normalize = (v) => str(v).replace(/\s+/g, ' ').toLowerCase();
const studentFullName = (s) => `${s.firstName} ${s.lastName ?? ''}`.trim();
const formatCreatedAt = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d ?? '').slice(0, 10));

const fullView = (s) => ({
  id: s.id,
  sponsorId: s.sponsorId,
  sponsorName: s.sponsorName,
  institution: s.institution,
  phone: s.phone,
  email: s.email,
  studentId: s.studentId,
  studentName: s.studentName,
  regNo: s.regNo,
  supports: s.supports,
  createdAt: formatCreatedAt(s.createdAt),
});

// What students see: never the sponsor's personal name, email or phone number.
const studentView = (s) => ({
  id: s.id,
  sponsorId: s.sponsorId,
  institution: s.institution,
  studentId: s.studentId,
  supports: s.supports,
  createdAt: formatCreatedAt(s.createdAt),
});

export function sponsorshipsRouter({ repos }) {
  const router = express.Router();
  const json = express.json({ limit: '10kb' });
  const requireSponsor = requireRole(repos.sessions, 'sponsor');
  const requireStudent = requireRole(repos.sessions, 'student');
  const requireAdmin = requireRole(repos.sessions, 'admin');

  // Sponsor enrolls support for a verified student.
  router.post('/sponsorships', requireSponsor, json, async (req, res) => {
    const sponsor = await repos.sponsors.findById(req.session.sponsorId);
    if (!sponsor) throw new ApiError(404, 'SPONSOR_NOT_FOUND', 'Your sponsor account no longer exists.');

    const body = req.body ?? {};
    const fields = {};
    const institution = str(body.institution).replace(/\s+/g, ' ');
    const phone = str(body.phone);
    const email = str(body.email).toLowerCase();
    const regNo = str(body.regNo).toUpperCase();
    const studentName = str(body.studentName);
    const rawSupports = body.supports;

    if (institution.length < 2 || institution.length > 120) fields.institution = 'Institution name is required.';
    if (!PHONE.test(phone)) fields.phone = 'Enter a valid 10-digit mobile number.';
    if (!EMAIL.test(email) || email.length > 120) fields.email = 'Enter a valid email ID.';
    if (!REG_NO.test(regNo)) fields.regNo = 'Enter a valid register number (6–15 letters or digits).';
    if (!studentName) fields.studentName = 'Enter the student’s name.';

    const supports = Array.isArray(rawSupports) ? [...new Set(rawSupports)] : [];
    if (!supports.length || supports.some((n) => !NEEDS.includes(n))) {
      fields.supports = 'Choose at least one valid type of support.';
    }

    if (Object.keys(fields).length) {
      throw new ApiError(400, 'VALIDATION_ERROR', Object.values(fields)[0], { fields });
    }

    const student = await repos.students.findByRegNo(regNo);
    if (!student) {
      throw new ApiError(400, 'STUDENT_NOT_FOUND', 'No student with this register number.', {
        fields: { regNo: 'No student with this register number.' },
      });
    }

    if (normalize(studentName) !== normalize(studentFullName(student))) {
      throw new ApiError(400, 'NAME_MISMATCH', 'Name does not match the register number.', {
        fields: { studentName: 'Name does not match the register number.' },
      });
    }

    const docs = await repos.documents.list({ regNo: student.regNo });
    const requiredTypes = Object.keys(DOC_TYPES);
    const verified = requiredTypes.every((t) => docs.some((d) => d.type === t && d.status === 'verified'));
    if (!verified) {
      throw new ApiError(409, 'STUDENT_NOT_VERIFIED', 'This student is still pending verification by the college.');
    }

    const studentNeeds = student.needs ?? [];
    if (supports.some((n) => !studentNeeds.includes(n))) {
      throw new ApiError(400, 'INVALID_SUPPORT', 'One or more selected items are not listed in this student’s needs.', {
        fields: { supports: 'Select only support types the student needs.' },
      });
    }

    const existing = await repos.sponsorships.list({ sponsorId: sponsor.id, studentId: student.id });
    const alreadyTaken = new Set(existing.flatMap((x) => x.supports));
    const dup = supports.filter((n) => alreadyTaken.has(n));
    if (dup.length) {
      throw new ApiError(409, 'ALREADY_ENROLLED', `You have already enrolled for ${dup.join(', ')} for this student.`, {
        fields: { supports: `Already enrolled for: ${dup.join(', ')}.` },
      });
    }

    const sponsorship = await repos.sponsorships.create({
      sponsorId: sponsor.id,
      sponsorName: sponsor.name,
      institution,
      phone,
      email,
      studentId: student.id,
      studentName: studentFullName(student),
      regNo: student.regNo,
      supports,
      createdAt: new Date(),
    });

    res.status(201).json({ ok: true, sponsorship: fullView(sponsorship) });
  });

  // Sponsor views their own enrollments.
  router.get('/sponsors/sponsorships', requireSponsor, async (req, res) => {
    const list = await repos.sponsorships.list({ sponsorId: req.session.sponsorId });
    res.json({ ok: true, sponsorships: list.map(fullView) });
  });

  // Student views sponsorships for themselves (no sponsor contact details).
  router.get('/students/me/sponsorships', requireStudent, async (req, res) => {
    const list = await repos.sponsorships.list({ studentId: req.session.studentId });
    res.json({ ok: true, sponsorships: list.map(studentView) });
  });

  // Admin views all sponsorships with full contact details.
  router.get('/admin/sponsorships', requireAdmin, async (req, res) => {
    const list = await repos.sponsorships.list();
    res.json({ ok: true, sponsorships: list.map(fullView) });
  });

  return router;
}
