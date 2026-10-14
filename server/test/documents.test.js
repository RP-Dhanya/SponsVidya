import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';
import { loadConfig, mongoUri } from '../src/config.js';
import { connectMongo, memoryRepos } from '../src/repos.js';

const ADMIN_PASSWORD = 'Test.admin#1';
const MB = 1024 * 1024;

const pdf = (extra = '') => Buffer.from(`%PDF-1.4\n1 0 obj<<>>endobj\n${extra}trailer<<>>\n%%EOF\n`);
const png = () =>
  Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20), Buffer.from('IEND'), Buffer.alloc(4)]);
const jpg = () => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(50), Buffer.from([0xff, 0xd9])]);

let server, base, dir, repos;
const tokens = {}; // student tokens by register number, plus admin

// `npm run test:mongo` runs the same tests against a throwaway database on the real cluster.
const useMongo = process.env.TEST_MONGO === '1';
const mongoTestDb = `sponsvidya_test_${Date.now()}`;

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'sv-test-'));
  repos = useMongo ? await connectMongo(mongoUri(), mongoTestDb) : memoryRepos();
  const app = await createApp(
    loadConfig({
      uploadDir: path.join(dir, 'uploads'),
      dataFile: path.join(dir, 'documents.json'),
      adminUsername: 'admin',
      adminPasswordHash: hashPassword(ADMIN_PASSWORD),
    }),
    repos,
  );
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  if (useMongo) await repos.dropDatabase();
  await repos.close();
  await rm(dir, { recursive: true, force: true });
});

const json = async (res) => ({ status: res.status, body: await res.json() });
const post = (url, body, token) =>
  fetch(`${base}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

function upload(regNo, type, content, name, { field = 'document', token = tokens[regNo.toUpperCase()] } = {}) {
  const form = new FormData();
  if (content !== undefined) form.append(field, new Blob([content]), name);
  return fetch(`${base}/students/${regNo}/documents/${type}`, {
    method: 'POST',
    body: form,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

const student = (overrides = {}) => ({
  fullName: 'Test Student',
  email: 'student@test.com',
  phone: '9876543210',
  regNo: 'rit2024cs001',
  department: 'CSE',
  year: 2,
  cgpa: 8.4,
  password: 'Student@123',
  ...overrides,
});

describe('student accounts', () => {
  test('registers a student and returns a session', async () => {
    const r = await json(await post('/students/register', student()));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.match(r.body.token, /^[0-9a-f]{64}$/);
    assert.equal(r.body.student.regNo, 'RIT2024CS001');
    assert.equal(r.body.student.firstName, 'Test');
    assert.equal(r.body.student.passwordHash, undefined);
    tokens.RIT2024CS001 = r.body.token;

    const r2 = await json(await post('/students/register', student({ fullName: 'Second Student', email: 'two@test.com', regNo: 'RIT2024CS002' })));
    tokens.RIT2024CS002 = r2.body.token;
  });

  test('reports invalid registration fields', async () => {
    const r = await json(await post('/students/register', student({ email: 'bad', phone: '123', cgpa: 11, password: 'short', department: 'X' })));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(r.body.error.fields).sort(), ['cgpa', 'department', 'email', 'password', 'phone']);
  });

  test('rejects duplicate email and register number', async () => {
    let r = await json(await post('/students/register', student({ regNo: 'RIT2024CS099' })));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'EMAIL_TAKEN');
    r = await json(await post('/students/register', student({ email: 'other@test.com' })));
    assert.equal(r.body.error.code, 'REG_NO_TAKEN');
  });

  test('logs in with the right password only', async () => {
    let r = await json(await post('/students/login', { email: 'STUDENT@test.com', password: 'wrong123' }));
    assert.equal(r.status, 401);
    r = await json(await post('/students/login', { email: 'nobody@test.com', password: 'wrong123' }));
    assert.equal(r.status, 401);
    r = await json(await post('/students/login', { email: 'student@test.com', password: 'Student@123' }));
    assert.equal(r.status, 200);
    assert.equal(r.body.student.email, 'student@test.com');
  });

  test('reads and updates the own profile', async () => {
    let r = await json(await fetch(`${base}/students/me`, auth(tokens.RIT2024CS001)));
    assert.equal(r.body.student.cgpa, 8.4);

    r = await json(
      await fetch(`${base}/students/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.RIT2024CS001}` },
        body: JSON.stringify({ needs: ['fees', 'laptop', 'fees'], cgpa: '8.75' }),
      }),
    );
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual(r.body.student.needs, ['fees', 'laptop']);
    assert.equal(r.body.student.cgpa, 8.75);

    r = await json(await fetch(`${base}/students/me`));
    assert.equal(r.status, 401);
  });

  test('sponsor directory hides contact details', async () => {
    const r = await json(await fetch(`${base}/students`));
    const s = r.body.students.find((x) => x.regNo === 'RIT2024CS001');
    assert.equal(s.email, undefined);
    assert.equal(s.phone, undefined);
    assert.deepEqual(s.needs, ['fees', 'laptop']);
  });
});

describe('student uploads', () => {
  test('health check', async () => {
    const { status, body } = await json(await fetch(`${base}/health`));
    assert.equal(status, 200);
    assert.equal(body.maxFileBytes, 5 * MB);
  });

  test('requires the student to be logged in and own the register number', async () => {
    let r = await json(await upload('RIT2024CS001', 'aadhaar', pdf(), 'a.pdf', { token: null }));
    assert.equal(r.status, 401);
    r = await json(await upload('RIT2024CS001', 'aadhaar', pdf(), 'a.pdf', { token: tokens.RIT2024CS002 }));
    assert.equal(r.status, 403);
    assert.equal(r.body.error.code, 'FORBIDDEN');
  });

  test('accepts a valid PDF, JPG and PNG', async () => {
    let r = await json(await upload('rit2024cs001', 'aadhaar', pdf(), 'aadhaar.pdf'));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.document.status, 'pending');
    assert.equal(r.body.document.regNo, 'RIT2024CS001');

    r = await json(await upload('RIT2024CS001', 'registration', jpg(), 'form.JPG'));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    r = await json(await upload('RIT2024CS001', 'income', png(), 'income.png'));
    assert.equal(r.status, 201, JSON.stringify(r.body));
  });

  test('replacing a pending document returns 200 and keeps a single file', async () => {
    const r = await json(await upload('RIT2024CS001', 'aadhaar', pdf('% v2\n'), 'aadhaar-v2.pdf'));
    assert.equal(r.status, 200);
    assert.equal(r.body.document.originalName, 'aadhaar-v2.pdf');
    const files = await readdir(path.join(dir, 'uploads', 'RIT2024CS001'));
    assert.equal(files.filter((f) => f.startsWith('aadhaar-')).length, 1);
  });

  test('rejects files of 5 MB or more', async () => {
    const big = Buffer.concat([pdf(), Buffer.alloc(5 * MB)]);
    const r = await json(await upload('RIT2024CS002', 'aadhaar', big, 'big.pdf'));
    assert.equal(r.status, 413);
    assert.equal(r.body.error.code, 'FILE_TOO_LARGE');
  });

  test('rejects a file of exactly 5 MB', async () => {
    const exact = Buffer.alloc(5 * MB);
    pdf().copy(exact);
    const r = await json(await upload('RIT2024CS002', 'aadhaar', exact, 'exact.pdf'));
    assert.equal(r.status, 413);
  });

  test('reports unsupported formats', async () => {
    const r = await json(await upload('RIT2024CS002', 'income', Buffer.from('hello'), 'notes.txt'));
    assert.equal(r.status, 422);
    const codes = r.body.error.issues.map((i) => i.code);
    assert.deepEqual(codes.sort(), ['UNSUPPORTED_CONTENT', 'UNSUPPORTED_EXTENSION']);
  });

  test('reports a PNG renamed to .pdf', async () => {
    const r = await json(await upload('RIT2024CS002', 'income', png(), 'income.pdf'));
    assert.equal(r.status, 422);
    assert.equal(r.body.error.issues[0].code, 'EXTENSION_MISMATCH');
  });

  test('reports password-protected and damaged PDFs', async () => {
    let r = await json(await upload('RIT2024CS002', 'income', pdf('/Encrypt 5 0 R\n'), 'locked.pdf'));
    assert.equal(r.status, 422);
    assert.ok(r.body.error.issues.some((i) => i.code === 'ENCRYPTED_PDF'));

    r = await json(await upload('RIT2024CS002', 'income', Buffer.from('%PDF-1.4\n1 0 obj'), 'cut.pdf'));
    assert.ok(r.body.error.issues.some((i) => i.code === 'CORRUPT_PDF'));
  });

  test('reports empty files', async () => {
    const r = await json(await upload('RIT2024CS002', 'income', Buffer.alloc(0), 'empty.pdf'));
    assert.equal(r.status, 422);
    assert.equal(r.body.error.issues[0].code, 'EMPTY_FILE');
  });

  test('reports a missing file and a wrong field name', async () => {
    let r = await json(await upload('RIT2024CS002', 'income', undefined));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'NO_FILE');

    r = await json(await upload('RIT2024CS002', 'income', pdf(), 'a.pdf', { field: 'file' }));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'UNEXPECTED_FIELD');
  });

  test('validates register number and document type', async () => {
    let r = await json(await upload('ab', 'income', pdf(), 'a.pdf'));
    assert.equal(r.body.error.code, 'INVALID_REG_NO');
    r = await json(await upload('RIT2024CS002', 'passport', pdf(), 'a.pdf'));
    assert.equal(r.body.error.code, 'INVALID_DOCUMENT_TYPE');
  });

  test('profile includes document status', async () => {
    const r = await json(await fetch(`${base}/students/me`, auth(tokens.RIT2024CS001)));
    assert.deepEqual(r.body.student.documents.map((d) => d.status), ['pending', 'pending', 'pending']);
    const dir = await json(await fetch(`${base}/students`));
    const s = dir.body.students.find((x) => x.regNo === 'RIT2024CS001');
    assert.deepEqual(Object.keys(s.documents[0]).sort(), ['status', 'type']);
  });
});

describe('admin review', () => {
  const login = (username, password) => post('/admin/login', { username, password });
  const adminFetch = (url, opts = {}) => fetch(`${base}${url}`, { ...opts, headers: { Authorization: `Bearer ${tokens.admin}`, ...opts.headers } });

  test('requires an admin session (a student token is not enough)', async () => {
    let r = await json(await fetch(`${base}/admin/documents`));
    assert.equal(r.status, 401);
    r = await json(await fetch(`${base}/admin/documents`, auth(tokens.RIT2024CS001)));
    assert.equal(r.status, 401);
    r = await json(await fetch(`${base}/admin/students`, auth(tokens.RIT2024CS001)));
    assert.equal(r.status, 401);
  });

  test('rejects wrong credentials and accepts the right ones', async () => {
    let r = await json(await login('admin', 'wrong-password'));
    assert.equal(r.status, 401);
    r = await json(await login('ADMIN', ADMIN_PASSWORD));
    assert.equal(r.status, 200);
    tokens.admin = r.body.token;
  });

  test('sees full student details', async () => {
    const r = await json(await adminFetch('/admin/students'));
    assert.equal(r.body.students.length, 2);
    assert.equal(r.body.students.find((s) => s.regNo === 'RIT2024CS001').email, 'student@test.com');
  });

  test('lists, downloads, rejects and verifies documents', async () => {
    const list = await json(await adminFetch('/admin/documents?regNo=RIT2024CS001'));
    assert.equal(list.body.count, 3);
    const aadhaar = list.body.documents.find((d) => d.type === 'aadhaar');

    const file = await adminFetch(`/admin/documents/${aadhaar.id}/file`);
    assert.equal(file.status, 200);
    assert.equal(file.headers.get('content-type'), 'application/pdf');
    assert.ok((await file.text()).startsWith('%PDF-'));

    const patch = (id, body) =>
      adminFetch(`/admin/documents/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

    let r = await json(await patch(aadhaar.id, { status: 'rejected' }));
    assert.equal(r.body.error.code, 'NOTE_REQUIRED');

    for (const d of list.body.documents) {
      r = await json(await patch(d.id, { status: 'verified' }));
      assert.equal(r.body.document.status, 'verified');
    }

    const status = await json(await fetch(`${base}/students/RIT2024CS001/documents`, auth(tokens.RIT2024CS001)));
    assert.equal(status.body.verified, true);

    r = await json(await upload('RIT2024CS001', 'aadhaar', pdf(), 'again.pdf'));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'ALREADY_VERIFIED');
  });

  test('logout ends sessions', async () => {
    await adminFetch('/admin/logout', { method: 'POST' });
    let r = await json(await adminFetch('/admin/documents'));
    assert.equal(r.status, 401);

    await post('/students/logout', {}, tokens.RIT2024CS002);
    r = await json(await fetch(`${base}/students/me`, auth(tokens.RIT2024CS002)));
    assert.equal(r.status, 401);
  });

  test('blocks after repeated failed logins', async () => {
    for (let i = 0; i < 5; i++) await login('admin', 'wrong');
    const r = await json(await login('admin', ADMIN_PASSWORD));
    assert.equal(r.status, 429);
  });
});
