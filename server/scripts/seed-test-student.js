// Creates the test student account in MongoDB (skips if it already exists).
// Usage: npm run seed-test-student
import { hashPassword } from '../src/auth.js';
import { loadConfig } from '../src/config.js';
import { connectMongo, DuplicateError } from '../src/repos.js';

const TEST_STUDENT = {
  firstName: 'Test',
  lastName: 'Student',
  email: 'student@test.com',
  phone: '9876543210',
  regNo: 'RIT2024CS001',
  department: 'CSE',
  year: 2,
  cgpa: 8.4,
  needs: ['fees', 'laptop'],
};
const PASSWORD = 'Student@123';

const config = loadConfig();
if (!config.mongoUri) {
  console.error('MongoDB is not configured in .env.');
  process.exit(1);
}
const repos = await connectMongo(config.mongoUri, config.mongoDb);
try {
  await repos.students.create({ ...TEST_STUDENT, passwordHash: hashPassword(PASSWORD), createdAt: new Date() });
  console.log(`Created test student ${TEST_STUDENT.email} / ${PASSWORD} (${TEST_STUDENT.regNo})`);
} catch (err) {
  if (err instanceof DuplicateError) console.log(`Test student already exists (${err.field} taken) — nothing to do.`);
  else throw err;
} finally {
  await repos.close();
}
