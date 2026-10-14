import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { connectMongo } from './repos.js';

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
  const hint =
    err.name === 'MongoServerSelectionError'
      ? ' — check your internet connection and that this IP is allowed in Atlas → Network Access.'
      : /auth/i.test(err.message)
        ? ' — check MONGODB_USERNAME and MONGODB_PASSWORD in .env.'
        : '';
  console.error(`Could not connect to MongoDB: ${err.message.replace(/\/\/[^@]*@/, '//***@')}${hint}`);
  process.exit(1);
}

try {
  const app = await createApp(config, repos);
  const server = app.listen(config.port, () => {
    console.log(`SponsVidya server listening on http://localhost:${config.port}`);
    console.log(`  uploads: ${config.uploadDir}`);
    if (!config.adminPasswordHash) {
      console.warn('  ADMIN_PASSWORD_HASH is not set — admin login is disabled. Run: npm run hash-password -- "<password>"');
    }
  });

  const shutdown = () => server.close(() => repos.close().finally(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (err) {
  console.error('Failed to start server:', err.message);
  await repos.close();
  process.exit(1);
}
