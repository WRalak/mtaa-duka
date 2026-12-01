/**
 * Queue catalogue. Phase 0 registers only `approvals`. Later slices add their queues here
 * (claims, payments, settlements, risk, notifications, reconciliation).
 *
 * There is deliberately NO job that releases holds or moves money (decisions D-5, D-16, D-18):
 * those only happen through an approved request in the API.
 */
export const QUEUES = {
  approvals: 'approvals',
} as const;

export const JOBS = {
  escalateOverdue: 'approvals.escalate',
} as const;
