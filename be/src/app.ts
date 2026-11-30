import cors from 'cors';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { Db } from 'mongodb';
import { authRoutes } from './features/auth/authRoutes.js';
import { dashboardRoutes } from './features/dashboards/dashboardRoutes.js';
import { eventRoutes } from './features/events/eventRoutes.js';
import { metricsRoutes } from './features/metrics/metricsRoutes.js';
import { healthRoutes } from './features/health/healthRoutes.js';
import { env } from './shared/config/env.js';
import { errorHandler, notFoundHandler } from './shared/http/errorHandler.js';

export interface AppOptions {
  authRateLimit?: number;
  ingestRateLimit?: number;
}

export function createApp(db: Db, options: AppOptions = {}): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env().TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env().APP_URL, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', healthRoutes(db));
  app.use('/api/events', eventRoutes(db, options.ingestRateLimit ?? env().INGEST_RATE_LIMIT_PER_MINUTE));
  app.use('/api/dashboards', dashboardRoutes(db));
  app.use('/api/metrics', metricsRoutes(db));
  app.use('/api/auth', authRoutes(db, options.authRateLimit ?? env().AUTH_RATE_LIMIT_PER_MINUTE));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
