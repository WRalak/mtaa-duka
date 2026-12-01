import './lib/context';
import express from 'express';
import helmet from 'helmet';
import type { AppDeps } from './lib/deps';
import { errorHandler, notFound } from './middleware/error-handler';
import { requestContext } from './middleware/request-id';
import { healthRoutes } from './modules/health/health.routes';
import { v1Routes } from './routes';

export type { AppDeps } from './lib/deps';

/** Middleware order: security headers → request id + logging → JSON → health → /v1 (rate limit, auth, audit, modules) → 404 → errors. */
export function createApp(deps: AppDeps) {
  const { db, logger, redis } = deps;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(requestContext(logger));
  app.use(express.json({ limit: '100kb' }));
  app.use('/health', healthRoutes(db, redis));
  app.use('/v1', v1Routes(deps));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
