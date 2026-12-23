import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';
import { loadConfig, mongoUri } from '../src/config.js';
import { connectMongo, memoryRepos } from '../src/repos.js';

const ADMIN_PASSWORD = 'Test.admin#1';
const pdf = () => Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

let server, base, repos;
const tokens = {};
let student1Id, student2Id;

const useMongo = process.env.TEST_MONGO === '1';
const mongoTestDb = `sponsvidya_sponsors_test_${Date.now()}`;

const json = async (res) => ({ status: res.status, body: await res.json() });
const send = (method, url, body, token) =>
  fetch(`${base}${url}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

const sponsorPayload = (overrides = {}) => ({
  fullName: 'Test Sponsor',
  institution: 'Test Foundation',
  email: 'sponsor@test.com',
  phone: '9876501234',
  password: 'Sponsor@123',
  ...overrides,
});

before(async () => {
  repos = useMongo ? await connectMongo(mongoUri(), mongoTestDb) : memoryRepos();
  const app = createApp(
    loadConfig({ adminUsername: 'admin', adminPasswordHash: hashPassword(ADMIN_PASSWORD) }),
    repos,
  );
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;

  // Seed admin + two students (one verified with needs, one unverified).
  tokens.admin = (await json(await send('POST', '/admin/login', { username: 'admin', password: ADMIN_PASSWORD }))).body.token;

  const s1 = await json(
    await send('POST', '/students/register', {
      fullName: 'Verified Student',
      email: 'verified@test.com',
      phone: '9876543210',
      regNo: 'RIT2024CS010',
      department: 'CSE',
      year: 2,
      cgpa: 8.5,
      password: 'Student@123',
    }),
  );
  tokens.s1 = s1.body.token;
  student1Id = s1.body.student.id;
  await send('PATCH', '/students/me', { needs: ['fees', 'laptop'] }, tokens.s1);

  for (const type of ['aadhaar', 'registration', 'income']) {
    const form = new FormData();
    form.append('document', new Blob([pdf()]), `${type}.pdf`);
    const up = await json(
      await fetch(`${base}/students/RIT2024CS010/documents/${type}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokens.s1}` },
        body: form,
      }),
    );
    await send('PATCH', `/admin/documents/${up.body.document.id}`, { status: 'verified' }, tokens.admin);
  }

  const s2 = await json(
    await send('POST', '/students/register', {
      fullName: 'Pending Student',
      email: 'pending@test.com',
      phone: '9876543211',
      regNo: 'RIT2024CS011',
      department: 'IT',
      year: 1,
      cgpa: 7.9,
      password: 'Student@123',
    }),
  );
  tokens.s2 = s2.body.token;
  student2Id = s2.body.student.id;
  await send('PATCH', '/students/me', { needs: ['hostel'] }, tokens.s2);
});

after(async () => {
  server.close();
  if (useMongo) await repos.dropDatabase();
  await repos.close();
});

describe('sponsor accounts', () => {
  test('registers a sponsor and rejects duplicates / bad fields', async () => {
    let r = await json(await send('POST', '/sponsors/register', sponsorPayload({ email: 'bad', phone: '123', institution: 'x', password: 'short', fullName: 'A' })));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(r.body.error.fields).sort(), ['email', 'fullName', 'institution', 'password', 'phone']);

    r = await json(await send('POST', '/sponsors/register', sponsorPayload()));
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.equal(r.body.sponsor.email, 'sponsor@test.com');
    assert.equal(r.body.sponsor.passwordHash, undefined);
    tokens.sponsor = r.body.token;

    r = await json(await send('POST', '/sponsors/register', sponsorPayload()));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'EMAIL_TAKEN');
  });

  test('logs in with valid credentials and enforces role isolation', async () => {
    let r = await json(await send('POST', '/sponsors/login', { email: 'sponsor@test.com', password: 'wrong' }));
    assert.equal(r.status, 401);

    r = await json(await send('POST', '/sponsors/login', { email: 'SPONSOR@test.com', password: 'Sponsor@123' }));
    assert.equal(r.status, 200);
    assert.equal(r.body.sponsor.institution, 'Test Foundation');

    // A student token cannot access sponsor routes, and a sponsor token cannot access admin routes.
    r = await json(await send('GET', '/sponsors/me', undefined, tokens.s1));
    assert.equal(r.status, 401);
    r = await json(await send('GET', '/admin/sponsors', undefined, tokens.sponsor));
    assert.equal(r.status, 401);
  });

  test('reads and updates own profile', async () => {
    let r = await json(await send('GET', '/sponsors/me', undefined, tokens.sponsor));
    assert.equal(r.status, 200);
    assert.equal(r.body.sponsor.name, 'Test Sponsor');

    r = await json(await send('PATCH', '/sponsors/me', { institution: 'Updated Trust', phone: '9123456789' }, tokens.sponsor));
    assert.equal(r.status, 200);
    assert.equal(r.body.sponsor.institution, 'Updated Trust');
    assert.equal(r.body.sponsor.phone, '9123456789');
  });
});

describe('sponsorships', () => {
  test('validates student verification, name match, and listed needs', async () => {
    const baseReq = {
      institution: 'Updated Trust',
      phone: '9123456789',
      email: 'contact@trust.org',
      studentName: 'Verified Student',
      regNo: 'RIT2024CS010',
      supports: ['fees'],
    };

    let r = await json(await send('POST', '/sponsorships', { ...baseReq, studentName: 'Wrong Name' }, tokens.sponsor));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'NAME_MISMATCH');

    r = await json(await send('POST', '/sponsorships', { ...baseReq, regNo: 'RIT2024CS011', studentName: 'Pending Student', supports: ['hostel'] }, tokens.sponsor));
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'STUDENT_NOT_VERIFIED');

    r = await json(await send('POST', '/sponsorships', { ...baseReq, supports: ['mess'] }, tokens.sponsor));
    assert.equal(r.status, 400);
    assert.equal(r.body.error.code, 'INVALID_SUPPORT');
  });

  test('creates a sponsorship, blocks duplicate support, and enforces privacy views', async () => {
    let r = await json(
      await send(
        'POST',
        '/sponsorships',
        {
          institution: 'Updated Trust',
          phone: '9123456789',
          email: 'contact@trust.org',
          studentName: 'verified   student',
          regNo: 'rit2024cs010',
          supports: ['fees', 'fees'],
        },
        tokens.sponsor,
      ),
    );
    assert.equal(r.status, 201, JSON.stringify(r.body));
    assert.deepEqual(r.body.sponsorship.supports, ['fees']);
    assert.equal(r.body.sponsorship.studentId, student1Id);

    // Duplicate enrollment for the same support is rejected.
    r = await json(
      await send(
        'POST',
        '/sponsorships',
        {
          institution: 'Updated Trust',
          phone: '9123456789',
          email: 'contact@trust.org',
          studentName: 'Verified Student',
          regNo: 'RIT2024CS010',
          supports: ['fees'],
        },
        tokens.sponsor,
      ),
    );
    assert.equal(r.status, 409);
    assert.equal(r.body.error.code, 'ALREADY_ENROLLED');

    // Sponsor sees full enrollment details.
    r = await json(await send('GET', '/sponsors/sponsorships', undefined, tokens.sponsor));
    assert.equal(r.body.sponsorships.length, 1);
    assert.equal(r.body.sponsorships[0].email, 'contact@trust.org');

    // Student sees only institution, supports, date, and ids — never sponsor contact info.
    r = await json(await send('GET', '/students/me/sponsorships', undefined, tokens.s1));
    assert.equal(r.body.sponsorships.length, 1);
    assert.equal(r.body.sponsorships[0].institution, 'Updated Trust');
    assert.equal(r.body.sponsorships[0].email, undefined);
    assert.equal(r.body.sponsorships[0].phone, undefined);
    assert.equal(r.body.sponsorships[0].sponsorName, undefined);

    // Another student sees no sponsorships.
    r = await json(await send('GET', '/students/me/sponsorships', undefined, tokens.s2));
    assert.equal(r.body.sponsorships.length, 0);
    assert.ok(student2Id);

    // Admin sees all sponsors and sponsorships with contact details.
    const adminSponsors = await json(await send('GET', '/admin/sponsors', undefined, tokens.admin));
    assert.equal(adminSponsors.body.sponsors.length, 1);
    assert.equal(adminSponsors.body.sponsors[0].passwordHash, undefined);

    const adminShips = await json(await send('GET', '/admin/sponsorships', undefined, tokens.admin));
    assert.equal(adminShips.body.sponsorships.length, 1);
    assert.equal(adminShips.body.sponsorships[0].phone, '9123456789');
  });

  test('logout revokes sponsor session', async () => {
    await send('POST', '/sponsors/logout', undefined, tokens.sponsor);
    const r = await json(await send('GET', '/sponsors/me', undefined, tokens.sponsor));
    assert.equal(r.status, 401);
  });
});
