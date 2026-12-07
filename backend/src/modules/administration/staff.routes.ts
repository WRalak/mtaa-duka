import { Router } from 'express';
import type { AppDeps } from '../../config/deps';
import { idempotent } from '../../common/middleware/idempotency';
import { requirePermission, requireStaff } from '../../common/security/rbac';
import { staffController } from './staff.controller';

/** /v1/admin/staff — Super admins manage staff (A15 matrix). */
export function staffAdminRoutes(deps: AppDeps): Router {
  const c = staffController(deps);
  const r = Router();
  r.use(requirePermission('staff.manage'));
  r.get('/', c.list);
  r.get('/invites', c.invites);
  r.post('/invites', idempotent(deps.db), c.invite);
  r.delete('/invites/:userId', c.revoke);
  r.post('/:userId/mfa-reset', idempotent(deps.db), c.mfaReset);
  return r;
}

/** /v1/staff/me — the signed-in staff member's own account (A24 activation, A26 security). */
export function staffSelfRoutes(deps: AppDeps): Router {
  const c = staffController(deps);
  const r = Router();
  r.get('/invitation', c.invitation);
  r.post('/activate', c.activate); // invited staff have no staff role yet; the service requires AAL2 + invitation
  r.get('/security', requireStaff(), c.security);
  r.post('/sessions/sign-out-others', requireStaff(), c.signOutOthers);
  r.delete('/sessions/:id', requireStaff(), c.endSession);
  return r;
}
