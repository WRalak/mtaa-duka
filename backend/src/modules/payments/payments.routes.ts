import { Router } from 'express';
import type { Db } from '../../database/db';
import { paymentsController } from './payments.controller';

/** Admin payments routes. Daraja integration (sandbox only until the D-17 gate) arrives in slice D. */
export function paymentsAdminRoutes(db: Db): Router {
  const c = paymentsController(db);
  const r = Router();
  r.get('/mode', c.mode);
  return r;
}
