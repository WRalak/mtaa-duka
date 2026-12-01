import { Router } from 'express';
import type { Redis } from 'ioredis';
import type { Env } from './config/env';
import type { Db } from './lib/db';
import { auditContext } from './middleware/audit';
import { authenticate } from './middleware/auth';
import { rateLimit } from './middleware/rate-limit';
import { requireStaff } from './middleware/rbac';
import { auditRoutes } from './modules/audit/audit.routes';
import { paymentsAdminRoutes } from './modules/payments/payments.routes';
import { approvalsRoutes } from './modules/staff/approvals.routes';
import { usersRoutes } from './modules/users/users.routes';

/** Mounts /v1/* per module. Each slice adds its module router here. */
export function v1Routes({ env, db, redis }: { env: Env; db: Db; redis?: Redis }): Router {
  const v1 = Router();
  v1.use(rateLimit({ name: 'v1-ip', points: 300, durationSec: 60, redis }));
  v1.use(authenticate(env));
  v1.use(rateLimit({ name: 'v1-user', points: 120, durationSec: 60, redis, key: 'user' }));
  v1.use(auditContext(db));

  v1.use('/me', usersRoutes(db));

  const admin = Router();
  admin.use(requireStaff());
  admin.use('/approvals', approvalsRoutes(db));
  admin.use('/audit', auditRoutes(db));
  admin.use('/payments', paymentsAdminRoutes(db));
  v1.use('/admin', admin);
  return v1;
}
