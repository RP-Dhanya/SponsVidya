import { ApiError } from './errors.js';
import { DOC_TYPES } from './config.js';

export const REG_NO = /^[A-Z0-9]{6,15}$/;

// Normalises and validates :regNo and :type before any upload bytes are read.
export function validateDocParams(req, res, next) {
  const regNo = String(req.params.regNo ?? '').trim().toUpperCase();
  if (!REG_NO.test(regNo)) {
    return next(new ApiError(400, 'INVALID_REG_NO', 'Register number must be 6–15 letters or digits.'));
  }
  req.regNo = regNo;
  if (req.params.type !== undefined && !DOC_TYPES[req.params.type]) {
    return next(
      new ApiError(400, 'INVALID_DOCUMENT_TYPE', `Unknown document type "${req.params.type}". Use one of: ${Object.keys(DOC_TYPES).join(', ')}.`),
    );
  }
  next();
}

// Rejects oversized requests from the Content-Length header, before reading the body.
export function limitContentLength(maxBytes) {
  const overhead = 64 * 1024; // room for multipart boundaries and headers
  return (req, res, next) => {
    const length = Number(req.headers['content-length']);
    if (Number.isFinite(length) && length > maxBytes + overhead) {
      res.set('Connection', 'close');
      return next(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The upload is too large. Documents must be smaller than 5 MB.'));
    }
    next();
  };
}

export function bearerToken(req) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

// Requires `Authorization: Bearer <token>` for a session of the given role.
// Sets req.session = { role, studentId }.
export function requireRole(sessions, role) {
  const who = role === 'admin' ? 'admin' : 'student';
  return async (req, res, next) => {
    const token = bearerToken(req);
    const session = token ? await sessions.find(token) : null;
    if (!session || session.role !== role) {
      return next(new ApiError(401, 'UNAUTHORIZED', `Your ${who} session has expired. Please log in again.`));
    }
    req.session = session;
    next();
  };
}
