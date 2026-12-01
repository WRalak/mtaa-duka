import { Router } from 'express';
import type { Db } from '../../lib/db';
import { idempotent } from '../../middleware/idempotency';
import { approvalsController } from './approvals.controller';

export function approvalsRoutes(db: Db): Router {
  const c = approvalsController(db);
  const r = Router();
  r.get('/', c.list);
  r.get('/:ref', c.get);
  r.post('/:ref/approve', idempotent(db), c.approve);
  r.post('/:ref/reject', idempotent(db), c.reject);
  return r;
}
