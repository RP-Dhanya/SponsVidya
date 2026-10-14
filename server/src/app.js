import cors from 'cors';
import express from 'express';
import { createLoginLimiter } from './auth.js';
import { MAX_FILE_BYTES } from './config.js';
import { errorHandler, notFound } from './errors.js';
import { adminAuthRouter } from './routes/admin.js';
import { documentsRouter } from './routes/documents.js';
import { studentsRouter } from './routes/students.js';
import { createStore } from './store.js';

// `repos` holds student accounts and sessions (MongoDB in production, in-memory in tests).
export async function createApp(config, repos) {
  const store = await createStore(config.dataFile);
  const limiter = createLoginLimiter();
  const app = express();

  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigins }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: 'sponsvidya-server', maxFileBytes: MAX_FILE_BYTES });
  });

  app.use('/api', adminAuthRouter({ ...config, repos, limiter }));
  app.use('/api', studentsRouter({ repos, store, sessionTtlMs: config.sessionTtlMs, limiter }));
  app.use('/api', documentsRouter({ store, uploadDir: config.uploadDir, repos }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
