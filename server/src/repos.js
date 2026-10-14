import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { MongoClient, ObjectId } from 'mongodb';

// Storage for student accounts and login sessions. Two implementations share one interface:
// MongoDB for the real server, in-memory for tests.

export class DuplicateError extends Error {
  constructor(field) {
    super(`Duplicate ${field}`);
    this.field = field;
  }
}

const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
const newToken = () => randomBytes(32).toString('hex');

// ── MongoDB ─────────────────────────────────────────────────────────────

export async function connectMongo(uri, dbName) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000, appName: 'sponsvidya-server' });
  await client.connect();
  const db = client.db(dbName);
  await db.command({ ping: 1 });

  const students = db.collection('students');
  const sessions = db.collection('sessions');
  await Promise.all([
    students.createIndex({ email: 1 }, { unique: true }),
    students.createIndex({ regNo: 1 }, { unique: true }),
    // Only a hash of each session token is stored; expired sessions are removed automatically.
    sessions.createIndex({ tokenHash: 1 }, { unique: true }),
    sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);

  const toStudent = (doc) => {
    if (!doc) return null;
    const { _id, ...rest } = doc;
    return { id: _id.toHexString(), ...rest };
  };
  const byId = (id) => (ObjectId.isValid(id) ? { _id: new ObjectId(id) } : null);

  return {
    close: () => client.close(),
    dropDatabase: () => db.dropDatabase(), // used by tests on throwaway databases only
    students: {
      async create(data) {
        try {
          const { insertedId } = await students.insertOne({ ...data });
          return toStudent({ _id: insertedId, ...data });
        } catch (err) {
          if (err.code === 11000) throw new DuplicateError(Object.keys(err.keyPattern ?? { email: 1 })[0]);
          throw err;
        }
      },
      findByEmail: async (email) => toStudent(await students.findOne({ email })),
      async findById(id) {
        const q = byId(id);
        return q ? toStudent(await students.findOne(q)) : null;
      },
      list: async () => (await students.find().sort({ createdAt: -1 }).toArray()).map(toStudent),
      async update(id, patch) {
        const q = byId(id);
        if (!q) return null;
        return toStudent(await students.findOneAndUpdate(q, { $set: patch }, { returnDocument: 'after' }));
      },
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
        return s && { role: s.role, studentId: s.studentId ?? null };
      },
      revoke: (token) => sessions.deleteOne({ tokenHash: tokenHash(token) }),
    },
  };
}

// ── In-memory (tests) ───────────────────────────────────────────────────

export function memoryRepos() {
  const students = new Map();
  const sessions = new Map();
  return {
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
      findById: async (id) => (students.has(id) ? { ...students.get(id) } : null),
      list: async () => [...students.values()].map((s) => ({ ...s })),
      async update(id, patch) {
        if (!students.has(id)) return null;
        students.set(id, { ...students.get(id), ...patch });
        return { ...students.get(id) };
      },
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
        return s && s.expiresAt > new Date() ? { role: s.role, studentId: s.studentId ?? null } : null;
      },
      revoke: async (token) => sessions.delete(tokenHash(token)),
    },
  };
}
