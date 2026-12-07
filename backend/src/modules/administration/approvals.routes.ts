import { Router } from 'express';
import type { AppDeps } from '../../config/deps';
import { idempotent } from '../../common/middleware/idempotency';
import { approvalsController } from './approvals.controller';

export function approvalsRoutes(deps: AppDeps): Router {
  const { db } = deps;
  const c = approvalsController(deps);
  const r = Router();
  r.get('/', c.list);
  r.get('/:ref', c.get);
  r.post('/:ref/approve', idempotent(db), c.approve);
  r.post('/:ref/reject', idempotent(db), c.reject);
  return r;
}
