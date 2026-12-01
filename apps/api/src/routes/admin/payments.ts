import { getConfig, type Db } from '@mtaani/db';
import { effectivePaymentsMode, movesRealMoney } from '@mtaani/domain';
import type { PaymentsMode } from '@mtaani/schemas';
import { Router } from 'express';

/** D-17: payments sit behind a flag; production needs recorded legal and Safaricom sign-off. */
export async function currentPaymentsMode(db: Db) {
  const [mode, legal, saf] = await Promise.all([
    getConfig<PaymentsMode>(db, 'payments.mode'),
    getConfig<string | null>(db, 'payments.legal_signoff_ref'),
    getConfig<string | null>(db, 'payments.safaricom_signoff_ref'),
  ]);
  const effective = effectivePaymentsMode({
    mode: mode.value,
    legalSignoffRef: legal.value,
    safaricomSignoffRef: saf.value,
  });
  return {
    mode: effective,
    movesRealMoney: movesRealMoney(effective),
    legalSignoff: Boolean(legal.value),
    safaricomSignoff: Boolean(saf.value),
  };
}

export function paymentsAdminRouter(db: Db): Router {
  const r = Router();
  r.get('/mode', async (_req, res) => res.json(await currentPaymentsMode(db)));
  return r;
}
