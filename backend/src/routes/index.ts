import { Router } from 'express';
import type { AppDeps } from '../config/deps';
import { auditContext } from '../common/middleware/audit';
import { authenticate } from '../common/security/authenticate';
import { rateLimit } from '../common/security/rate-limit';
import { requireStaff } from '../common/security/rbac';
import { auditRoutes } from '../modules/audit-logs/audit.routes';
import { paymentsAdminRoutes } from '../modules/payments/payments.routes';
import { approvalsRoutes } from '../modules/administration/approvals.routes';
import { staffAdminRoutes, staffSelfRoutes } from '../modules/administration/staff.routes';
import { usersRoutes } from '../modules/users/users.routes';

/** Mounts /v1/* per module. Each slice adds its module router here. */
export function v1Routes(deps: AppDeps): Router {
  const { env, db, redis } = deps;
  const v1 = Router();
  v1.use(rateLimit({ name: 'v1-ip', points: 300, durationSec: 60, redis }));
  v1.use(authenticate(env));
  v1.use(rateLimit({ name: 'v1-user', points: 120, durationSec: 60, redis, key: 'user' }));
  v1.use(auditContext(db));

  v1.use('/me', usersRoutes(deps));
  v1.use('/staff/me', staffSelfRoutes(deps));

  const admin = Router();
  admin.use(requireStaff());
  admin.use('/approvals', approvalsRoutes(deps));
  admin.use('/staff', staffAdminRoutes(deps));
  admin.use('/audit', auditRoutes(db));
  admin.use('/payments', paymentsAdminRoutes(db));
  v1.use('/admin', admin);
  return v1;
}
