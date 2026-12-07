import { getConfig } from '../../config/pilot-settings';
import type { Queryable } from '../../database/db';
import type { PaymentsMode } from '@mtaani/types';

/**
 * Payments feature flag (decision D-17). Production money movement stays off until BOTH the written legal
 * assessment of the escrow/licensing question and the Safaricom account arrangements are recorded.
 */
export interface PaymentsConfig {
  mode: PaymentsMode;
  legalSignoffRef?: string | null;
  safaricomSignoffRef?: string | null;
}

export class PaymentsModeError extends Error {}

export function effectivePaymentsMode(cfg: PaymentsConfig): PaymentsMode {
  if (cfg.mode === 'production' && (!cfg.legalSignoffRef || !cfg.safaricomSignoffRef)) {
    throw new PaymentsModeError('Production payments need recorded legal and Safaricom sign-off.');
  }
  return cfg.mode;
}

export function movesRealMoney(mode: PaymentsMode): boolean {
  return mode === 'production';
}

/** Current mode from pilot settings, refusing production unless both sign-offs are recorded. */
export async function currentPaymentsMode(q: Queryable) {
  const [mode, legal, saf] = await Promise.all([
    getConfig<PaymentsMode>(q, 'payments.mode'),
    getConfig<string | null>(q, 'payments.legal_signoff_ref'),
    getConfig<string | null>(q, 'payments.safaricom_signoff_ref'),
  ]);
  const effective = effectivePaymentsMode({ mode: mode.value, legalSignoffRef: legal.value, safaricomSignoffRef: saf.value });
  return { mode: effective, movesRealMoney: movesRealMoney(effective), legalSignoff: Boolean(legal.value), safaricomSignoff: Boolean(saf.value) };
}
