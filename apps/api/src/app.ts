import './lib/context';
import type { Db } from '@mtaani/db';
import express from 'express';
import helmet from 'helmet';
import type { Redis } from 'ioredis';
import type { Env } from './env';
import type { Logger } from './lib/logger';
import { authenticate, requireStaff } from './middleware/auth';
import { errorHandler, notFound } from './middleware/errorHandler';
import { rateLimit } from './middleware/rateLimit';
import { requestContext } from './middleware/requestId';
import { approvalsRouter } from './routes/admin/approvals';
import { auditRouter } from './routes/admin/audit';
import { paymentsAdminRouter } from './routes/admin/payments';
import { healthRouter } from './routes/health';
import { meRouter } from './routes/me';

export interface AppDeps {
  env: Env;
  db: Db;
  logger: Logger;
  redis?: Redis;
}

export function createApp({ env, db, logger, redis }: AppDeps) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(requestContext(logger));
  app.use(express.json({ limit: '100kb' }));

  app.use('/health', healthRouter(db, redis));

  const v1 = express.Router();
  v1.use(rateLimit({ name: 'v1-ip', points: 300, durationSec: 60, redis }));
  v1.use(authenticate(env));
  v1.use(rateLimit({ name: 'v1-user', points: 120, durationSec: 60, redis, key: 'user' }));
  v1.use('/me', meRouter(db));

  const admin = express.Router();
  admin.use(requireStaff());
  admin.use('/approvals', approvalsRouter(db));
  admin.use('/audit', auditRouter(db));
  admin.use('/payments', paymentsAdminRouter(db));
  v1.use('/admin', admin);

  app.use('/v1', v1);
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
