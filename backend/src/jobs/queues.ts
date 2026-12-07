/**
 * Queue catalogue. Phase 0 runs approval escalation only. Later slices add, in jobs/:
 * claim-expiry, quote-timeout, payment-timeout, mpesa-reconcile, dispatch-offer-timeout, settlement-run,
 * payout-retry, risk-scan, notify.
 *
 * No job releases holds, moves float or pays out outside an approved, scheduled settlement (D-5, D-16, D-17, D-18).
 */
export const QUEUES = {
  approvals: 'approvals',
} as const;

export const JOBS = {
  approvalEscalation: 'approval-escalation',
} as const;
