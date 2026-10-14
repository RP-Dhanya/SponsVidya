import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { DOC_TYPES, MAX_FILE_BYTES } from '../config.js';
import { ApiError } from '../errors.js';
import { inspectDocument } from '../fileCheck.js';
import { limitContentLength, requireRole, validateDocParams } from '../middleware.js';

// What API clients see — never the on-disk path.
export const publicDocument = (r) => ({
  id: r.id,
  regNo: r.regNo,
  type: r.type,
  label: DOC_TYPES[r.type].label,
  status: r.status,
  originalName: r.originalName,
  mimeType: r.mimeType,
  size: r.size,
  sha256: r.sha256,
  uploadedAt: r.uploadedAt,
  reviewedAt: r.reviewedAt ?? null,
  note: r.note ?? '',
});

// Keep the original name for display only, stripped of path parts and control characters.
const cleanName = (name) =>
  path.basename(String(name || 'document')).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').slice(0, 150);

export function documentsRouter({ store, uploadDir, repos }) {
  const router = express.Router();

  // Files are held in memory (max 5 MB) so they can be inspected before anything touches disk.
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_BYTES - 1, files: 1, fields: 5, parts: 6, fieldSize: 1024 },
  });

  // ── Student endpoints (Authorization: Bearer <student session token>) ─

  const requireStudent = requireRole(repos.sessions, 'student');

  // A student may only upload or view documents for their own register number.
  const ownRegNo = async (req, res, next) => {
    const student = await repos.students.findById(req.session.studentId);
    if (!student) return next(new ApiError(401, 'UNAUTHORIZED', 'Your student account no longer exists.'));
    if (student.regNo !== req.regNo) {
      return next(new ApiError(403, 'FORBIDDEN', 'You can only upload or view documents for your own register number.'));
    }
    next();
  };

  // Upload (or replace) one verification document.
  router.post(
    '/students/:regNo/documents/:type',
    validateDocParams,
    requireStudent,
    ownRegNo,
    limitContentLength(MAX_FILE_BYTES),
    upload.single('document'),
    async (req, res) => {
      const { regNo } = req;
      const { type } = req.params;

      if (!req.file) {
        throw new ApiError(
          400,
          'NO_FILE',
          'No file was received. Send multipart/form-data with the file in a field named "document".',
        );
      }

      const { detected, ext, issues } = inspectDocument(req.file, MAX_FILE_BYTES);
      if (issues.length) {
        throw new ApiError(422, 'INVALID_DOCUMENT', `The ${DOC_TYPES[type].label} could not be accepted.`, { issues });
      }

      const existing = store.find(regNo, type);
      if (existing?.status === 'verified') {
        throw new ApiError(409, 'ALREADY_VERIFIED', `The ${DOC_TYPES[type].label} for ${regNo} is already verified and can't be replaced.`);
      }

      const dir = path.join(uploadDir, regNo);
      await mkdir(dir, { recursive: true });
      const storedName = `${type}-${Date.now()}${detected.extensions.includes(ext) ? ext : detected.extensions[0]}`;
      await writeFile(path.join(dir, storedName), req.file.buffer, { flag: 'wx' });

      const record = await store.upsert({
        id: existing?.id ?? randomUUID(),
        regNo,
        type,
        status: 'pending',
        originalName: cleanName(req.file.originalname),
        storedName,
        mimeType: detected.mime,
        size: req.file.size,
        sha256: createHash('sha256').update(req.file.buffer).digest('hex'),
        uploadedAt: new Date().toISOString(),
        reviewedAt: null,
        note: '',
      });

      // Replace: remove the previous file only after the new one is safely recorded.
      if (existing?.storedName) await rm(path.join(dir, existing.storedName), { force: true });

      res.status(existing ? 200 : 201).json({
        ok: true,
        message: `${DOC_TYPES[type].label} received. It is pending verification by the college.`,
        document: publicDocument(record),
      });
    },
  );

  // Status of all three documents for a student.
  router.get('/students/:regNo/documents', validateDocParams, requireStudent, ownRegNo, (req, res) => {
    const documents = Object.fromEntries(
      Object.entries(DOC_TYPES).map(([type, meta]) => {
        const r = store.find(req.regNo, type);
        return [type, r ? publicDocument(r) : { type, label: meta.label, status: 'not_submitted' }];
      }),
    );
    const missing = Object.values(documents).filter((d) => d.status === 'not_submitted').map((d) => d.label);
    res.json({
      ok: true,
      regNo: req.regNo,
      verified: Object.values(documents).every((d) => d.status === 'verified'),
      missing,
      documents,
    });
  });

  // ── Admin endpoints (Authorization: Bearer <session token>) ──────────

  const admin = requireRole(repos.sessions, 'admin');

  router.get('/admin/documents', admin, (req, res) => {
    const { status, type, regNo } = req.query;
    const list = store
      .list()
      .filter((r) => (!status || r.status === status) && (!type || r.type === type) && (!regNo || r.regNo === String(regNo).toUpperCase()))
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .map(publicDocument);
    res.json({ ok: true, count: list.length, documents: list });
  });

  router.get('/admin/documents/:id/file', admin, (req, res, next) => {
    const r = store.get(req.params.id);
    if (!r) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'No document with this id.');
    res.type(r.mimeType);
    res.set('Content-Disposition', `inline; filename="${r.originalName.replace(/"/g, '')}"`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.sendFile(path.join(uploadDir, r.regNo, r.storedName), (err) => {
      if (!err) return;
      if (err.code === 'ENOENT') {
        next(new ApiError(410, 'FILE_MISSING', 'The document record exists but its file is missing on the server. Ask the student to upload it again.'));
      } else next(err);
    });
  });

  router.patch('/admin/documents/:id', admin, express.json({ limit: '10kb' }), async (req, res) => {
    const r = store.get(req.params.id);
    if (!r) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'No document with this id.');
    const { status, note = '' } = req.body ?? {};
    if (!['verified', 'rejected'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'status must be "verified" or "rejected".');
    }
    if (status === 'rejected' && String(note).trim().length < 10) {
      throw new ApiError(400, 'NOTE_REQUIRED', 'Give the student a reason for rejection (at least 10 characters).');
    }
    const updated = await store.update(r.id, {
      status,
      note: status === 'rejected' ? String(note).trim().slice(0, 500) : '',
      reviewedAt: new Date().toISOString(),
    });
    res.json({ ok: true, document: publicDocument(updated) });
  });

  return router;
}
