export const cx = (...classes) => classes.filter(Boolean).join(' ');

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const today = () => new Date().toISOString().slice(0, 10);

export const fullName = (s) => `${s.firstName} ${s.lastName ?? ''}`.trim();

export const formatBytes = (bytes) => {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const normalize = (v) => v.trim().replace(/\s+/g, ' ').toLowerCase();
