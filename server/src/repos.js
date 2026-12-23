import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { GridFSBucket, MongoClient, ObjectId } from 'mongodb';

// Storage for student accounts, sponsor accounts, sponsorships, login sessions and verification
// documents. Two implementations share one interface: MongoDB for the real server, in-memory for tests.
//
// documents.list(filter) accepts { regNo, regNos, status, type } and returns newest first.
// sponsorships.list(filter) accepts { sponsorId, studentId } and returns newest first.

export class DuplicateError extends Error {
  constructor(field) {
    super(`Duplicate ${field}`);
    this.field = field;
  }
}

const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('hex');

// ── MongoDB ─────────────────────────────────────────────────────────────

// A readable explanation of a connection failure, with the password masked.
export function describeMongoError(err) {
  const hint =
    err.name === 'MongoServerSelectionError'
      ? ' — check the network and that this server is allowed in Atlas → Network Access.'
      : /auth/i.test(err.message)
        ? ' — check MONGODB_USERNAME and MONGODB_PASSWORD.'
        : '';
  return `${err.message.replace(/\/\/[^@]*@/, '//***@')}${hint}`;
}

export async function connectMongo(uri, dbName) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000, appName: 'sponsvidya-server' });
  await client.connect();
  const db = client.db(dbName);
  await db.command({ ping: 1 });

  const students = db.collection('students');
  const sponsors = db.collection('sponsors');
  const sponsorships = db.collection('sponsorships');
  const sessions = db.collection('sessions');
  const documents = db.collection('documents');
  // The uploaded files themselves are stored in GridFS (documentFiles.files / documentFiles.chunks).
  const files = new GridFSBucket(db, { bucketName: 'documentFiles' });
  await Promise.all([
    students.createIndex({ email: 1 }, { unique: true }),
    students.createIndex({ regNo: 1 }, { unique: true }),
    sponsors.createIndex({ email: 1 }, { unique: true }),
    sponsorships.createIndex({ sponsorId: 1, createdAt: -1 }),
    sponsorships.createIndex({ studentId: 1, createdAt: -1 }),
    sponsorships.createIndex({ createdAt: -1 }),
    // Only a hash of each session token is stored; expired sessions are removed automatically.
    sessions.createIndex({ tokenHash: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    // One current document per student per type.
    documents.createIndex({ regNo: 1, type: 1 }, { unique: true }),
  ]);

  const toDoc = (d) => {
    if (!d) return null;
    const { _id, ...rest } = d;
    return { id: _id, ...rest };
  };
  const docQuery = ({ regNo, regNos, status, type } = {}) => ({
    ...(regNo && { regNo }),
    ...(regNos && { regNo: { $in: regNos } }),
    ...(status && { status }),
    ...(type && { type }),
  });

  const toRecord = (doc) => {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return { id: _id.toHexString(), ...rest };
  };
  const byId = (id) => (ObjectId.isValid(id) ? { _id: new ObjectId(id) } : null);
  const sponsorshipQuery = ({ sponsorId, studentId } = {}) => ({
    ...(sponsorId && { sponsorId }),
    ...(studentId && { studentId }),
  });

  return {
    close: () => client.close(),
    dropDatabase: () => db.dropDatabase(), // used by tests on throwaway databases only
    fileCount: () => db.collection('documentFiles.files').countDocuments(), // test helper
    students: {
      async create(data) {
        try {
          const { insertedId } = await students.insertOne({ ...data });
          return toRecord({ _id: insertedId, ...data });
        } catch (err) {
          if (err.code === 11000) throw new DuplicateError(Object.keys(err.keyPattern ?? { email: 1 })[0]);
          throw err;
        }
      },
      findByEmail: async (email) => toRecord(await students.findOne({ email })),
      findByRegNo: async (regNo) => toRecord(await students.findOne({ regNo })),
      async findById(id) {
        const q = byId(id);
        return q ? toRecord(await students.findOne(q)) : null;
      },
      list: async () => (await students.find().sort({ createdAt: -1 }).toArray()).map(toRecord),
      async update(id, patch) {
        const q = byId(id);
        if (!q) return null;
        return toRecord(await students.findOneAndUpdate(q, { $set: patch }, { returnDocument: 'after' }));
      },
    },
    sponsors: {
      async create(data) {
        try {
          const { insertedId } = await sponsors.insertOne({ ...data });
          return toRecord({ _id: insertedId, ...data });
        } catch (err) {
          if (err.code === 11000) throw new DuplicateError(Object.keys(err.keyPattern ?? { email: 1 })[0]);
          throw err;
        }
      },
      findByEmail: async (email) => toRecord(await sponsors.findOne({ email })),
      async findById(id) {
        const q = byId(id);
        return q ? toRecord(await sponsors.findOne(q)) : null;
      },
      list: async () => (await sponsors.find().sort({ createdAt: -1 }).toArray()).map(toRecord),
      async update(id, patch) {
        const q = byId(id);
        if (!q) return null;
        return toRecord(await sponsors.findOneAndUpdate(q, { $set: patch }, { returnDocument: 'after' }));
      },
    },
    sponsorships: {
      async create(data) {
        const { insertedId } = await sponsorships.insertOne({ ...data });
        return toRecord({ _id: insertedId, ...data });
      },
      list: async (filter) => (await sponsorships.find(sponsorshipQuery(filter)).sort({ createdAt: -1 }).toArray()).map(toRecord),
    },
    sessions: {
      async create(data, ttlMs) {
        const token = newToken();
        const expiresAt = new Date(Date.now() + ttlMs);
        await sessions.insertOne({ ...data, tokenHash: tokenHash(token), expiresAt, createdAt: new Date() });
        return { token, expiresAt: expiresAt.toISOString() };
      },
      async find(token) {
        const s = await sessions.findOne({ tokenHash: tokenHash(token), expiresAt: { $gt: new Date() } });
        return s && { role: s.role, studentId: s.studentId ?? null, sponsorId: s.sponsorId ?? null };
      },
      revoke: (token) => sessions.deleteOne({ tokenHash: tokenHash(token) }),
    },
    documents: {
      list: async (filter) => (await documents.find(docQuery(filter)).sort({ uploadedAt: -1 }).toArray()).map(toDoc),
      get: async (id) => toDoc(await documents.findOne({ _id: String(id) })),
      find: async (regNo, type) => toDoc(await documents.findOne({ regNo, type })),
      async upsert({ id, ...rest }) {
        await documents.replaceOne({ regNo: rest.regNo, type: rest.type }, { _id: id, ...rest }, { upsert: true });
        return { id, ...rest };
      },
      async update(id, patch) {
        return toDoc(await documents.findOneAndUpdate({ _id: String(id) }, { $set: patch }, { returnDocument: 'after' }));
      },
      saveFile(buffer, { filename, contentType }) {
        return new Promise((resolve, reject) => {
          const stream = files.openUploadStream(filename, { metadata: { contentType } });
          stream.once('error', reject);
          stream.once('finish', () => resolve(stream.id.toHexString()));
          stream.end(buffer);
        });
      },
      // Returns the file's bytes, or null if it no longer exists.
      async readFile(fileId) {
        if (!ObjectId.isValid(fileId)) return null;
        try {
          const chunks = [];
          for await (const chunk of files.openDownloadStream(new ObjectId(fileId))) chunks.push(chunk);
          return Buffer.concat(chunks);
        } catch (err) {
          if (/FileNotFound|file not found/i.test(`${err.code} ${err.message}`)) return null;
          throw err;
        }
      },
      async deleteFile(fileId) {
        if (!ObjectId.isValid(fileId)) return;
        await files.delete(new ObjectId(fileId)).catch(() => {}); // already gone is fine
      },
    },
  };
}

// ── In-memory (tests) ───────────────────────────────────────────────────

export function memoryRepos() {
  const students = new Map();
  const sponsors = new Map();
  const sponsorships = new Map();
  const sessions = new Map();
  const documents = new Map();
  const files = new Map();
  const matches = (d, { regNo, regNos, status, type } = {}) =>
    (!regNo || d.regNo === regNo) && (!regNos || regNos.includes(d.regNo)) && (!status || d.status === status) && (!type || d.type === type);
  const byTimeDesc = (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  return {
    fileCount: async () => files.size, // test helper
    documents: {
      list: async (filter) =>
        [...documents.values()]
          .filter((d) => matches(d, filter))
          .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
          .map((d) => ({ ...d })),
      get: async (id) => (documents.has(id) ? { ...documents.get(id) } : null),
      async find(regNo, type) {
        const d = [...documents.values()].find((x) => x.regNo === regNo && x.type === type);
        return d ? { ...d } : null;
      },
      async upsert(record) {
        for (const [id, d] of documents) if (d.regNo === record.regNo && d.type === record.type) documents.delete(id);
        documents.set(record.id, { ...record });
        return { ...record };
      },
      async update(id, patch) {
        if (!documents.has(id)) return null;
        documents.set(id, { ...documents.get(id), ...patch });
        return { ...documents.get(id) };
      },
      async saveFile(buffer) {
        const id = randomUUID();
        files.set(id, Buffer.from(buffer));
        return id;
      },
      readFile: async (fileId) => files.get(fileId) ?? null,
      deleteFile: async (fileId) => void files.delete(fileId),
    },
    close: async () => {},
    students: {
      async create(data) {
        for (const s of students.values()) {
          if (s.email === data.email) throw new DuplicateError('email');
          if (s.regNo === data.regNo) throw new DuplicateError('regNo');
        }
        const s = { id: randomUUID(), ...data };
        students.set(s.id, s);
        return { ...s };
      },
      async findByEmail(email) {
        const s = [...students.values()].find((x) => x.email === email);
        return s ? { ...s } : null;
      },
      async findByRegNo(regNo) {
        const s = [...students.values()].find((x) => x.regNo === regNo);
        return s ? { ...s } : null;
      },
      findById: async (id) => (students.has(id) ? { ...students.get(id) } : null),
      list: async () => [...students.values()].map((s) => ({ ...s })),
      async update(id, patch) {
        if (!students.has(id)) return null;
        students.set(id, { ...students.get(id), ...patch });
        return { ...students.get(id) };
      },
    },
    sponsors: {
      async create(data) {
        for (const s of sponsors.values()) {
          if (s.email === data.email) throw new DuplicateError('email');
        }
        const s = { id: randomUUID(), ...data };
        sponsors.set(s.id, s);
        return { ...s };
      },
      async findByEmail(email) {
        const s = [...sponsors.values()].find((x) => x.email === email);
        return s ? { ...s } : null;
      },
      findById: async (id) => (sponsors.has(id) ? { ...sponsors.get(id) } : null),
      list: async () => [...sponsors.values()].sort(byTimeDesc).map((s) => ({ ...s })),
      async update(id, patch) {
        if (!sponsors.has(id)) return null;
        sponsors.set(id, { ...sponsors.get(id), ...patch });
        return { ...sponsors.get(id) };
      },
    },
    sponsorships: {
      async create(data) {
        const s = { id: randomUUID(), ...data };
        sponsorships.set(s.id, s);
        return { ...s };
      },
      list: async ({ sponsorId, studentId } = {}) =>
        [...sponsorships.values()]
          .filter((x) => (!sponsorId || x.sponsorId === sponsorId) && (!studentId || x.studentId === studentId))
          .sort(byTimeDesc)
          .map((x) => ({ ...x })),
    },
    sessions: {
      async create(data, ttlMs) {
        const token = newToken();
        const expiresAt = new Date(Date.now() + ttlMs);
        sessions.set(tokenHash(token), { ...data, expiresAt });
        return { token, expiresAt: expiresAt.toISOString() };
      },
      async find(token) {
        const s = sessions.get(tokenHash(token));
        return s && s.expiresAt > new Date() ? { role: s.role, studentId: s.studentId ?? null, sponsorId: s.sponsorId ?? null } : null;
      },
      revoke: async (token) => sessions.delete(tokenHash(token)),
    },
  };
}
