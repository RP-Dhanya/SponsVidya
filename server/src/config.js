import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // files must be strictly smaller than 5 MB

// The three documents a student must submit, keyed by the value used in the URL.
// `layer` matches the verification keys used by the frontend.
export const DOC_TYPES = {
  aadhaar: { label: 'Aadhaar card', layer: 'identity' },
  registration: { label: 'College registration form', layer: 'enrollment' },
  income: { label: 'Income certificate', layer: 'financial' },
};

// Keep in step with frontend/src/lib/constants.js.
export const DEPARTMENTS = ['CSE', 'IT', 'AI & DS', 'ECE', 'EEE', 'Mechanical', 'Civil', 'MBA'];
export const NEEDS = ['fees', 'laptop', 'hostel', 'mess'];

// Builds the MongoDB connection string from .env. Either set MONGODB_URI directly, or
// MONGODB_USERNAME + MONGODB_PASSWORD + MONGODB_HOSTS (+ MONGODB_OPTIONS).
export function mongoUri(env = process.env) {
  if (env.MONGODB_URI) return env.MONGODB_URI;
  const { MONGODB_USERNAME: user, MONGODB_PASSWORD: pass, MONGODB_HOSTS: hosts, MONGODB_OPTIONS: options } = env;
  if (!user || !pass || !hosts) return '';
  return `mongodb://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${hosts}/${options ? `?${options}` : ''}`;
}

export function loadConfig(overrides = {}) {
  return {
    port: Number(process.env.PORT) || 5000,
    corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    adminUsername: process.env.ADMIN_USERNAME || 'admin',
    adminPasswordHash: process.env.ADMIN_PASSWORD_HASH || '',
    sessionTtlMs: (Number(process.env.SESSION_HOURS) || 8) * 60 * 60 * 1000,
    uploadDir: path.resolve(serverRoot, process.env.UPLOAD_DIR || 'uploads'),
    dataFile: path.resolve(serverRoot, process.env.DATA_FILE || 'data/documents.json'),
    mongoUri: mongoUri(),
    mongoDb: process.env.MONGODB_DB || 'sponsvidya',
    ...overrides,
  };
}
