// Vercel serverless entry point for the backend. vercel.json routes every /api/* request here,
// while the frontend (frontend/dist) is served from the same domain — so no CORS or API URL setup.
// The MongoDB connection and Express app are created once per warm instance and reused.
import { createApp } from '../server/src/app.js';
import { loadConfig } from '../server/src/config.js';
import { connectMongo, describeMongoError } from '../server/src/repos.js';

let appPromise;

function getApp() {
  appPromise ??= (async () => {
    const config = loadConfig();
    if (!config.mongoUri) throw new Error('MongoDB is not configured (set the MONGODB_* environment variables in Vercel).');
    const repos = await connectMongo(config.mongoUri, config.mongoDb);
    return createApp(config, repos);
  })().catch((err) => {
    appPromise = undefined; // retry on the next request
    throw err;
  });
  return appPromise;
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (err) {
    console.error('Startup failed:', describeMongoError(err));
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: false, error: { code: 'SERVER_UNAVAILABLE', message: 'The server could not connect to the database. Please try again shortly.' } }));
  }
}
