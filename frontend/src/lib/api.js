// Client for the SponsVidya server (../server). In development Vite proxies /api to it;
// set VITE_API_URL to call a server on another address.
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', issues = [], fields = {} } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.issues = issues; // problems found in an uploaded file
    this.fields = fields; // per-field validation messages
  }
}

const OFFLINE = 'Cannot reach the SponsVidya server. Make sure it is running (cd server && npm run dev).';

const toError = (status, data) =>
  new ApiError(data?.error?.message || `The server returned an error (${status}).`, {
    status,
    code: data?.error?.code,
    issues: data?.error?.issues ?? [],
    fields: data?.error?.fields ?? {},
  });

async function request(path, { method = 'GET', token, json } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(json !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiError(OFFLINE, { code: 'NETWORK_ERROR' });
  }
  const data = await res.json().catch(() => null);
  // A non-JSON reply means we didn't reach the API (proxy down, or no server behind this URL).
  if (!data) throw new ApiError(OFFLINE, { status: res.status, code: 'NETWORK_ERROR' });
  if (!res.ok || !data?.ok) throw toError(res.status, data);
  return data;
}

const enc = encodeURIComponent;

export const api = {
  adminLogin: (username, password) => request('/admin/login', { method: 'POST', json: { username, password } }),
  adminLogout: (token) => request('/admin/logout', { method: 'POST', token }),
  adminDocuments: (token) => request('/admin/documents', { token }),
  reviewDocument: (token, id, status, note) =>
    request(`/admin/documents/${enc(id)}`, { method: 'PATCH', token, json: { status, note } }),
  adminStudents: (token) => request('/admin/students', { token }),
  adminSponsors: (token) => request('/admin/sponsors', { token }),
  adminSponsorships: (token) => request('/admin/sponsorships', { token }),

  studentRegister: (form) => request('/students/register', { method: 'POST', json: form }),
  studentLogin: (email, password) => request('/students/login', { method: 'POST', json: { email, password } }),
  studentLogout: (token) => request('/students/logout', { method: 'POST', token }),
  studentMe: (token) => request('/students/me', { token }),
  updateStudentMe: (token, patch) => request('/students/me', { method: 'PATCH', token, json: patch }),
  studentSponsorships: (token) => request('/students/me/sponsorships', { token }),
  studentDirectory: () => request('/students'),

  sponsorRegister: (form) => request('/sponsors/register', { method: 'POST', json: form }),
  sponsorLogin: (email, password) => request('/sponsors/login', { method: 'POST', json: { email, password } }),
  sponsorLogout: (token) => request('/sponsors/logout', { method: 'POST', token }),
  sponsorMe: (token) => request('/sponsors/me', { token }),
  updateSponsorMe: (token, patch) => request('/sponsors/me', { method: 'PATCH', token, json: patch }),
  sponsorSponsorships: (token) => request('/sponsors/sponsorships', { token }),
  createSponsorship: (token, payload) => request('/sponsorships', { method: 'POST', token, json: payload }),

  // Opens a document in a new tab (the request needs the admin token, so a plain link won't do).
  async openDocument(token, id) {
    const tab = window.open('', '_blank');
    let res;
    try {
      res = await fetch(`${BASE}/admin/documents/${enc(id)}/file`, { headers: { Authorization: `Bearer ${token}` } });
    } catch {
      tab?.close();
      throw new ApiError(OFFLINE, { code: 'NETWORK_ERROR' });
    }
    if (!res.ok) {
      tab?.close();
      throw toError(res.status, await res.json().catch(() => null));
    }
    const url = URL.createObjectURL(await res.blob());
    if (tab) tab.location.href = url;
    else window.location.assign(url);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  },

  // Uses XMLHttpRequest so upload progress can be shown.
  uploadDocument(token, regNo, type, file, onProgress) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${BASE}/students/${enc(regNo)}/documents/${enc(type)}`);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        let data = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          /* not JSON */
        }
        if (xhr.status >= 200 && xhr.status < 300 && data?.ok) resolve(data);
        // The hosting platform (e.g. Vercel, 4.5 MB request cap) can reject large uploads before our server sees them.
        else if (!data && xhr.status === 413) {
          reject(new ApiError('This file is too large to upload. Please use a file smaller than 4.5 MB.', { status: 413, code: 'FILE_TOO_LARGE' }));
        } else if (!data) reject(new ApiError(OFFLINE, { status: xhr.status, code: 'NETWORK_ERROR' }));
        else reject(toError(xhr.status, data));
      };
      xhr.onerror = () => reject(new ApiError(OFFLINE, { code: 'NETWORK_ERROR' }));
      const form = new FormData();
      form.append('document', file, file.name);
      xhr.send(form);
    });
  },
};
