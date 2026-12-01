import './lib/context';
import express from 'express';
import helmet from 'helmet';
import type { Redis } from 'ioredis';
import type { Env } from './config/env';
import type { Db } from './lib/db';
import type { Logger } from './lib/logger';
import { errorHandler, notFound } from './middleware/error-handler';
import { requestContext } from './middleware/request-id';
import { healthRoutes } from './modules/health/health.routes';
import { v1Routes } from './routes';

export interface AppDeps {
  env: Env;
  db: Db;
  logger: Logger;
  redis?: Redis;
}

/** Middleware order: security headers → request id + logging → JSON → health → /v1 (rate limit, auth, audit, modules) → 404 → errors. */
export function createApp({ env, db, logger, redis }: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(requestContext(logger));
  app.use(express.json({ limit: '100kb' }));
  app.use('/health', healthRoutes(db, redis));
  app.use('/v1', v1Routes({ env, db, redis }));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
