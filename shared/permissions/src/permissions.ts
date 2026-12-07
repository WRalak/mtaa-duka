import type { ApprovalAction, StaffRole } from '@mtaani/types';

/**
 * Permissions that are ENFORCED today. Each one names the places that check it, so the API and the admin
 * dashboard can't disagree. Only rules already decided are listed here; the wider page-visibility policy is
 * open decision N-20 and the A15 matrix (matrix.ts) is a working policy awaiting B-11.
 *
 * Any active staff member with an AAL2 session may use the admin area; these narrow it further.
 */
export const PERMISSIONS = {
  /** Invite staff, change roles, request authenticator resets (API /v1/admin/staff, admin /staff and /roles). */
  'staff.manage': ['super_admin'],
  /** See every audit entry; other staff see only their own actions (API /v1/admin/audit, admin /audit). */
  'audit.view_all': ['super_admin', 'fraud_investigator'],
  /** Decide requests that passed their due time (D-6 escalation). */
  'approvals.decide_escalated': ['super_admin'],
} as const satisfies Record<string, readonly StaffRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: StaffRole | null | undefined, permission: Permission): boolean {
  return !!role && (PERMISSIONS[permission] as readonly StaffRole[]).includes(role);
}

/**
 * Who may APPROVE (check) each sensitive action. Working policy from the A15 matrix and the financial workflows
 * (maker-checker table); exact roles awaiting confirmation (B-11/N-2). The requester can never approve their own
 * request (D-6), whatever their role — that is enforced separately, in code and in the database.
 */
export const CHECKER_ROLES: Record<ApprovalAction, readonly StaffRole[]> = {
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

/** Roles that may decide a request in its current state. */
export function deciderRoles(action: ApprovalAction, status: 'pending' | 'escalated'): readonly StaffRole[] {
  return status === 'escalated' ? PERMISSIONS['approvals.decide_escalated'] : CHECKER_ROLES[action];
}

/** Admin pages that need a permission beyond "active staff". Pages not listed are visible to all staff (N-20). */
export const PAGE_PERMISSIONS: Record<string, Permission> = {
  '/staff': 'staff.manage',
  '/staff/invite': 'staff.manage',
  '/roles': 'staff.manage',
};
