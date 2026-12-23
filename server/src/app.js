import cors from 'cors';
import express from 'express';
import { createLoginLimiter } from './auth.js';
import { MAX_FILE_BYTES } from './config.js';
import { errorHandler, notFound } from './errors.js';
import { adminAuthRouter } from './routes/admin.js';
import { documentsRouter } from './routes/documents.js';
import { sponsorsRouter } from './routes/sponsors.js';
import { sponsorshipsRouter } from './routes/sponsorships.js';
import { studentsRouter } from './routes/students.js';

// `repos` holds students, sponsors, sponsorships, sessions and documents (MongoDB in production, in-memory in tests).
export function createApp(config, repos) {
  const limiter = createLoginLimiter();
  const app = express();

  app.disable('x-powered-by');
  // Behind a hosting proxy (Vercel, Render…) this makes req.ip the visitor's real address.
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use(cors({ origin: config.corsOrigins }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: 'sponsvidya-server', maxFileBytes: MAX_FILE_BYTES });
  });

  app.use('/api', adminAuthRouter({ ...config, repos, limiter }));
  app.use('/api', studentsRouter({ repos, sessionTtlMs: config.sessionTtlMs, limiter }));
  app.use('/api', sponsorsRouter({ repos, sessionTtlMs: config.sessionTtlMs, limiter }));
  app.use('/api', sponsorshipsRouter({ repos }));
  app.use('/api', documentsRouter({ repos }));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
