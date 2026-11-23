import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Db } from 'mongodb';
import { healthRoutes } from './features/health/healthRoutes.js';
import { env } from './shared/config/env.js';
import { errorHandler, notFoundHandler } from './shared/http/errorHandler.js';

export function createApp(db: Db): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env().APP_URL, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', healthRoutes(db));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
