import { Router } from 'express';
import type { Db } from '../../lib/db';
import { usersController } from './users.controller';

export function usersRoutes(db: Db): Router {
  const c = usersController(db);
  const r = Router();
  r.get('/', c.me);
  return r;
}
