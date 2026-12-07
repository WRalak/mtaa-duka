import { API_VERSION_PREFIX } from '@mtaani/constants';
import './common/security/auth-context';
import express from 'express';
import helmet from 'helmet';
import type { AppDeps } from './config/deps';
import { errorHandler, notFound } from './common/middleware/error-handler';
import { apiDocs } from './common/middleware/api-docs';
import { clientVersionGate } from './common/middleware/client-version';
import { policyReader } from './modules/releases/releases.service';
import { releaseHeader } from './common/middleware/release';
import { requestContext } from './common/middleware/request-id';
import { releaseOf } from './config/env';
import { healthRoutes } from './modules/health/health.routes';
import { v1Routes } from './routes';

export type { AppDeps } from './config/deps';

/**
 * Middleware order: security headers → release header → request id + logging → JSON → health → docs (non-production)
 * → /v1 (client version gate, rate limit, auth, audit, modules) → 404 → errors.
 */
export function createApp(deps: AppDeps, opts: { draining?: () => boolean } = {}) {
  const { db, env, logger, redis } = deps;
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(releaseHeader(releaseOf(env)));
  app.use(requestContext(logger));
  app.use(express.json({ limit: '100kb' }));
  app.use('/health', healthRoutes(db, redis, { version: env.APP_VERSION, sha: env.GIT_SHA, env: env.APP_ENV, draining: opts.draining ?? (() => false) }));
  if (env.apiDocsEnabled) app.use(apiDocs());
  app.use(API_VERSION_PREFIX, clientVersionGate(policyReader(db)), v1Routes(deps));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
