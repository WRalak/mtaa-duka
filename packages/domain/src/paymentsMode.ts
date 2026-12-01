import type { PaymentsMode } from '@mtaani/schemas';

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
