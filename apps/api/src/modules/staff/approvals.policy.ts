import type { ApprovalAction, ApprovalStatus, StaffRole } from '@mtaani/types';

/**
 * Who may APPROVE (check) each sensitive action. Working policy from the A15 matrix and
 * docs/spec/06-financial-workflows.md §6.10; exact roles awaiting confirmation (B-11/N-2).
 * The requester can never approve their own request (D-6), whatever their role.
 */
export const checkerRoles: Record<ApprovalAction, readonly StaffRole[]> = {
  'refund.above_limit': ['finance_manager'],
  'hold.place': ['finance_manager', 'super_admin'],
  'hold.release': ['finance_manager', 'super_admin'],
  'hold.outcome': ['finance_manager', 'super_admin'],
  'payout_destination.verify': ['finance_manager'],
  'float.topup': ['finance_manager'],
  'case.decision': ['super_admin'],
  'config.publish': ['finance_manager', 'super_admin'],
  'ledger.adjustment': ['finance_manager', 'super_admin'],
  'verification.reject': ['verification', 'super_admin'],
  'staff.role_change': ['super_admin'],
  'account.restrict': ['super_admin', 'fraud_investigator'],
  'staff.mfa_reset': ['super_admin'],
};

export interface ApprovalForDecision {
  action: ApprovalAction;
  status: ApprovalStatus;
  requestedBy: string;
}

export interface Decider {
  userId: string;
  staffRole: StaffRole | null;
}

export type DecisionCheck =
  { ok: true } | { ok: false; code: 'SELF_APPROVAL_FORBIDDEN' | 'ROLE_NOT_ALLOWED' | 'APPROVAL_NOT_PENDING' };

/** Rules for deciding (approve or reject) a request. Escalated requests go to Super admins only. */
export function checkDecision(approval: ApprovalForDecision, decider: Decider): DecisionCheck {
  if (approval.status !== 'pending' && approval.status !== 'escalated')
    return { ok: false, code: 'APPROVAL_NOT_PENDING' };
  if (approval.requestedBy === decider.userId) return { ok: false, code: 'SELF_APPROVAL_FORBIDDEN' };
  const allowed: readonly StaffRole[] =
    approval.status === 'escalated' ? ['super_admin'] : checkerRoles[approval.action];
  if (!decider.staffRole || !allowed.includes(decider.staffRole))
    return { ok: false, code: 'ROLE_NOT_ALLOWED' };
  return { ok: true };
}
