import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { DOC_TYPES, MAX_FILE_BYTES } from '../config.js';
import { ApiError } from '../errors.js';
import { inspectDocument } from '../fileCheck.js';
import { limitContentLength, requireRole, validateDocParams } from '../middleware.js';

// What API clients see — never the storage ids.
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

// Documents (records + files) are stored through `repos.documents` — MongoDB/GridFS in production.
export function documentsRouter({ repos }) {
  const router = express.Router();
  const docs = repos.documents;

  // Files are held in memory (max 5 MB) so they can be inspected before anything is stored.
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

      const { detected, issues } = inspectDocument(req.file, MAX_FILE_BYTES);
      if (issues.length) {
        throw new ApiError(422, 'INVALID_DOCUMENT', `The ${DOC_TYPES[type].label} could not be accepted.`, { issues });
      }

      const existing = await docs.find(regNo, type);
      if (existing?.status === 'verified') {
        throw new ApiError(409, 'ALREADY_VERIFIED', `The ${DOC_TYPES[type].label} for ${regNo} is already verified and can't be replaced.`);
      }

      const originalName = cleanName(req.file.originalname);
      const fileId = await docs.saveFile(req.file.buffer, { filename: `${regNo}-${type}-${originalName}`, contentType: detected.mime });

      let record;
      try {
        record = await docs.upsert({
          id: existing?.id ?? randomUUID(),
          regNo,
          type,
          status: 'pending',
          originalName,
          fileId,
          mimeType: detected.mime,
          size: req.file.size,
          sha256: createHash('sha256').update(req.file.buffer).digest('hex'),
          uploadedAt: new Date().toISOString(),
          reviewedAt: null,
          note: '',
        });
      } catch (err) {
        await docs.deleteFile(fileId); // don't leave an orphaned file behind
        throw err;
      }

      // Replace: remove the previous file only after the new one is safely recorded.
      if (existing?.fileId) await docs.deleteFile(existing.fileId);

      res.status(existing ? 200 : 201).json({
        ok: true,
        message: `${DOC_TYPES[type].label} received. It is pending verification by the college.`,
        document: publicDocument(record),
      });
    },
  );

  // Status of all three documents for a student.
  router.get('/students/:regNo/documents', validateDocParams, requireStudent, ownRegNo, async (req, res) => {
    const mine = await docs.list({ regNo: req.regNo });
    const documents = Object.fromEntries(
      Object.entries(DOC_TYPES).map(([type, meta]) => {
        const r = mine.find((d) => d.type === type);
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

  // ── Admin endpoints (Authorization: Bearer <admin session token>) ────

  const admin = requireRole(repos.sessions, 'admin');

  router.get('/admin/documents', admin, async (req, res) => {
    const { status, type, regNo } = req.query;
    const list = (
      await docs.list({
        status: typeof status === 'string' ? status : undefined,
        type: typeof type === 'string' ? type : undefined,
        regNo: typeof regNo === 'string' ? regNo.toUpperCase() : undefined,
      })
    ).map(publicDocument);
    res.json({ ok: true, count: list.length, documents: list });
  });

  router.get('/admin/documents/:id/file', admin, async (req, res) => {
    const r = await docs.get(req.params.id);
    if (!r) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'No document with this id.');
    const file = await docs.readFile(r.fileId);
    if (!file) {
      throw new ApiError(410, 'FILE_MISSING', 'The document record exists but its file is missing. Ask the student to upload it again.');
    }
    res.type(r.mimeType);
    res.set('Content-Disposition', `inline; filename="${r.originalName.replace(/"/g, '')}"`);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'private, no-store');
    res.send(file);
  });

  router.patch('/admin/documents/:id', admin, express.json({ limit: '10kb' }), async (req, res) => {
    const r = await docs.get(req.params.id);
    if (!r) throw new ApiError(404, 'DOCUMENT_NOT_FOUND', 'No document with this id.');
    const { status, note = '' } = req.body ?? {};
    if (!['verified', 'rejected'].includes(status)) {
      throw new ApiError(400, 'INVALID_STATUS', 'status must be "verified" or "rejected".');
    }
    if (status === 'rejected' && String(note).trim().length < 10) {
      throw new ApiError(400, 'NOTE_REQUIRED', 'Give the student a reason for rejection (at least 10 characters).');
    }
    const updated = await docs.update(r.id, {
      status,
      note: status === 'rejected' ? String(note).trim().slice(0, 500) : '',
      reviewedAt: new Date().toISOString(),
    });
    res.json({ ok: true, document: publicDocument(updated) });
  });

  return router;
}
