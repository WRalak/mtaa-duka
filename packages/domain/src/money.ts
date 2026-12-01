/**
 * Money rules (decisions D-2, D-3). All amounts are whole Kenyan shillings held as integers.
 * Commission is computed per shop sub-order on its eligible goods subtotal and rounded half up
 * to the nearest shilling. The same function is used for payments, refunds and settlements.
 */

export class MoneyError extends Error {}

function assertWholeKsh(n: number, name: string): void {
  if (!Number.isSafeInteger(n)) throw new MoneyError(`${name} must be a whole number of shillings, got ${n}`);
}

/** Basis points: 800 = 8%. */
export function roundHalfUpKsh(amountKsh: number, rateBp: number): number {
  assertWholeKsh(amountKsh, 'amount');
  assertWholeKsh(rateBp, 'rateBp');
  if (amountKsh < 0) throw new MoneyError('amount must not be negative');
  if (rateBp < 0 || rateBp > 10_000) throw new MoneyError('rateBp must be between 0 and 10000');
  // Integer-only: floor((amount * rate + 5000) / 10000) is half-up for non-negative inputs.
  return Math.floor((amountKsh * rateBp + 5_000) / 10_000);
}

export interface AllocationCommission {
  eligibleSubtotal: number;
  rateBp: number;
  commission: number;
  owedToShop: number;
}

/** Commission for one shop sub-order. Delivery and service fees are never part of `eligibleSubtotal`. */
export function allocationCommission(eligibleSubtotal: number, rateBp: number): AllocationCommission {
  const commission = roundHalfUpKsh(eligibleSubtotal, rateBp);
  return { eligibleSubtotal, rateBp, commission, owedToShop: eligibleSubtotal - commission };
}

export interface CommissionRecalculation {
  before: AllocationCommission;
  after: AllocationCommission;
  /** Commission given back because the eligible subtotal fell. */
  commissionReversal: number;
  /** Reduction in the amount owed to the shop if the shop is liable for the refund. */
  shopPayableReduction: number;
}

/**
 * Recalculate a shop sub-order's commission after a refund or eligible adjustment reduces its subtotal.
 * Whether the shop is liable at all is business decision B-6; this only computes the amounts.
 */
export function recalculateAfterReduction(
  eligibleSubtotal: number,
  reduction: number,
  rateBp: number,
): CommissionRecalculation {
  assertWholeKsh(reduction, 'reduction');
  if (reduction < 0 || reduction > eligibleSubtotal)
    throw new MoneyError('reduction must be between 0 and the subtotal');
  const before = allocationCommission(eligibleSubtotal, rateBp);
  const after = allocationCommission(eligibleSubtotal - reduction, rateBp);
  const commissionReversal = before.commission - after.commission;
  return { before, after, commissionReversal, shopPayableReduction: reduction - commissionReversal };
}

/** "KSh 1,250" — the format used on every screen. */
export function formatKsh(amountKsh: number): string {
  assertWholeKsh(amountKsh, 'amount');
  const abs = Math.abs(amountKsh).toLocaleString('en-KE');
  return amountKsh < 0 ? `− KSh ${abs}` : `KSh ${abs}`;
}
