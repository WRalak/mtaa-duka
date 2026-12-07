import { assertWholeKsh, MoneyError, roundHalfUpKsh } from '@mtaani/shared-utils';

/**
 * Commission (decisions D-2, D-3): flat rate (pilot 8%, config `commission.rate_bp`) on each shop sub-order's
 * eligible goods subtotal, rounded half up to the nearest shilling per sub-order. Delivery and service fees are
 * never part of the subtotal.
 */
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

