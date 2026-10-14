import path from 'node:path';

// Detect the real file type from its first bytes — the browser-supplied MIME type and the
// file name can't be trusted.
const KINDS = [
  {
    kind: 'pdf',
    mime: 'application/pdf',
    label: 'PDF document',
    extensions: ['.pdf'],
    matches: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-',
  },
  {
    kind: 'png',
    mime: 'image/png',
    label: 'PNG image',
    extensions: ['.png'],
    matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  {
    kind: 'jpeg',
    mime: 'image/jpeg',
    label: 'JPG image',
    extensions: ['.jpg', '.jpeg'],
    matches: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
];

const ALLOWED_EXTENSIONS = KINDS.flatMap((k) => k.extensions);

/**
 * Checks an uploaded file and returns every problem found, so the student can fix them all at once.
 * @returns {{ detected: object|null, ext: string, issues: {code: string, message: string}[] }}
 */
export function inspectDocument(file, maxBytes) {
  const issues = [];
  const add = (code, message) => issues.push({ code, message });
  const buf = file.buffer;
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!buf || buf.length === 0) {
    add('EMPTY_FILE', 'The file is empty.');
    return { detected: null, ext, issues };
  }
  if (buf.length >= maxBytes) {
    add('FILE_TOO_LARGE', `The file is ${(buf.length / 1048576).toFixed(2)} MB. Documents must be smaller than 5 MB.`);
  }

  if (!ext) add('MISSING_EXTENSION', 'The file name has no extension. Use a .pdf, .jpg, .jpeg or .png file.');
  else if (!ALLOWED_EXTENSIONS.includes(ext)) add('UNSUPPORTED_EXTENSION', `"${ext}" files are not accepted. Use PDF, JPG or PNG.`);

  const detected = KINDS.find((k) => k.matches(buf)) ?? null;
  if (!detected) {
    add('UNSUPPORTED_CONTENT', 'The file content is not a valid PDF, JPG or PNG. It may be corrupted or a different format that was renamed.');
  } else if (ALLOWED_EXTENSIONS.includes(ext) && !detected.extensions.includes(ext)) {
    add('EXTENSION_MISMATCH', `The file is named "${ext}" but its content is a ${detected.label}. Rename it or export it again.`);
  }

  if (detected?.kind === 'pdf') {
    const tail = buf.subarray(Math.max(0, buf.length - 2048)).toString('latin1');
    if (!tail.includes('%%EOF')) add('CORRUPT_PDF', 'The PDF looks incomplete or damaged (missing end-of-file marker). Download or scan it again.');
    if (buf.includes('/Encrypt')) add('ENCRYPTED_PDF', 'The PDF is password-protected. Upload a version without a password so it can be verified.');
  }
  if (detected?.kind === 'png' && !buf.subarray(Math.max(0, buf.length - 12)).includes(Buffer.from('IEND'))) {
    add('CORRUPT_IMAGE', 'The PNG image looks incomplete or damaged. Take or export the picture again.');
  }

  return { detected, ext, issues };
}
