// Usage: npm run hash-password -- "your new admin password"
// Prints a line to paste into server/.env.
import { hashPassword } from '../src/auth.js';

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run hash-password -- "your new admin password"');
  process.exit(1);
}
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`);
