// Test sponsor account for trying out the portals, added on startup if missing.
// (The test student lives in MongoDB — create it with `npm run seed-test-student` in /server.)
// To remove it before launch, set ENABLE_TEST_ACCOUNTS to false.
import { hashPassword } from '../lib/hash';

export const ENABLE_TEST_ACCOUNTS = true;

const TEST_SPONSOR = {
  id: 'test-sponsor',
  name: 'Test Sponsor',
  institution: 'Test Foundation',
  email: 'sponsor@test.com',
  phone: '9876501234',
  joinedAt: '2026-10-14',
};

export const TEST_DATA = { sponsors: ENABLE_TEST_ACCOUNTS ? [TEST_SPONSOR] : [] };

export const TEST_USERS = ENABLE_TEST_ACCOUNTS
  ? [
      { id: 'test-user-sponsor', role: 'sponsor', email: 'sponsor@test.com', passwordHash: hashPassword('Sponsor@123'), name: 'Test Sponsor', profileId: 'test-sponsor' },
    ]
  : [];

// Adds any test records that aren't already present (matched by id), keeping existing data.
export const withTestRecords = (list, tests) => [...tests.filter((t) => !list.some((x) => x.id === t.id)), ...list];
