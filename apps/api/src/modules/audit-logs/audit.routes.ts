import { Router } from 'express';
import type { Db } from '../../database/db';
import { auditController } from './audit.controller';

export function auditRoutes(db: Db): Router {
  const c = auditController(db);
  const r = Router();
  r.get('/', c.list);
  return r;
}
