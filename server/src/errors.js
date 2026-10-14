import multer from 'multer';

// Every error response has the same shape:
// { ok: false, error: { code, message, issues? } }
export class ApiError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

const MULTER_ERRORS = {
  LIMIT_FILE_SIZE: [413, 'FILE_TOO_LARGE', 'The file is too large. Documents must be smaller than 5 MB.'],
  LIMIT_FILE_COUNT: [400, 'TOO_MANY_FILES', 'Upload one document at a time.'],
  LIMIT_PART_COUNT: [400, 'TOO_MANY_PARTS', 'The upload has too many form fields.'],
  LIMIT_FIELD_COUNT: [400, 'TOO_MANY_FIELDS', 'The upload has too many form fields.'],
  LIMIT_FIELD_VALUE: [400, 'FIELD_TOO_LONG', 'A form field value is too long.'],
};

export function notFound(req, res) {
  res.status(404).json({ ok: false, error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}.` } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  let status = 500;
  let body = { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' };

  if (err instanceof ApiError) {
    status = err.status;
    body = { code: err.code, message: err.message, ...err.extra };
  } else if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      status = 400;
      body = {
        code: 'UNEXPECTED_FIELD',
        message: `Unexpected file field "${err.field}". Send the file in a form field named "document".`,
      };
    } else {
      const [s, code, message] = MULTER_ERRORS[err.code] ?? [400, 'UPLOAD_ERROR', err.message];
      status = s;
      body = { code, message };
    }
  } else if (err.type === 'entity.too.large') {
    status = 413;
    body = { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' };
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    body = { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' };
  } else if (/multipart|boundary|unexpected end of form/i.test(err.message ?? '')) {
    // Raised by the multipart parser for broken or truncated uploads.
    status = 400;
    body = { code: 'MALFORMED_UPLOAD', message: 'The upload was incomplete or not valid multipart/form-data. Please try again.' };
  }

  if (status >= 500) console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  res.status(status).json({ ok: false, error: body });
}
