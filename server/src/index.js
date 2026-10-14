// Local / long-running server entry point (npm run dev, npm start).
// On Vercel, api/index.js is used instead.
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectMongo, describeMongoError } from './repos.js';

const config = loadConfig();

if (!config.mongoUri) {
  console.error('MongoDB is not configured. Set MONGODB_USERNAME, MONGODB_PASSWORD and MONGODB_HOSTS (or MONGODB_URI) in .env.');
  process.exit(1);
}

let repos;
try {
  repos = await connectMongo(config.mongoUri, config.mongoDb);
  console.log(`Connected to MongoDB (database "${config.mongoDb}")`);
} catch (err) {
  console.error(`Could not connect to MongoDB: ${describeMongoError(err)}`);
  process.exit(1);
}

const app = createApp(config, repos);
const server = app.listen(config.port, () => {
  console.log(`SponsVidya server listening on http://localhost:${config.port}`);
  if (!config.adminPasswordHash) {
    console.warn('  ADMIN_PASSWORD_HASH is not set — admin login is disabled. Run: npm run hash-password -- "<password>"');
  }
});

const shutdown = () => server.close(() => repos.close().finally(() => process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
