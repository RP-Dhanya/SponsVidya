// Creates the test sponsor account in MongoDB (skips if it already exists).
// Usage: npm run seed-test-sponsor
import { hashPassword } from '../src/auth.js';
import { loadConfig } from '../src/config.js';
import { connectMongo, DuplicateError } from '../src/repos.js';

const TEST_SPONSOR = {
  name: 'Test Sponsor',
  institution: 'Test Foundation',
  email: 'sponsor@test.com',
  phone: '9876501234',
};
const PASSWORD = 'Sponsor@123';

const config = loadConfig();
if (!config.mongoUri) {
  console.error('MongoDB is not configured in .env.');
  process.exit(1);
}
const repos = await connectMongo(config.mongoUri, config.mongoDb);
try {
  await repos.sponsors.create({ ...TEST_SPONSOR, passwordHash: hashPassword(PASSWORD), createdAt: new Date() });
  console.log(`Created test sponsor ${TEST_SPONSOR.email} / ${PASSWORD}`);
} catch (err) {
  if (err instanceof DuplicateError) console.log(`Test sponsor already exists (${err.field} taken) — nothing to do.`);
  else throw err;
} finally {
  await repos.close();
}
