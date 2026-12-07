import type { RequestHandler } from 'express';
import type { Db } from '../../database/db';
import { currentPaymentsMode } from './payments-mode.service';

export function paymentsController(db: Db) {
  const mode: RequestHandler = async (_req, res) => {
    res.json(await currentPaymentsMode(db));
  };
  return { mode };
}
