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
  /** Create and edit service areas, request activation, deactivate at once (API /v1/admin/service-areas, admin /neighbourhoods, A13 / A27). */
  'service_areas.manage': ['super_admin', 'ops_manager'],
  /** Propose app version rules: minimum, latest, store link, message (API /v1/admin/app-releases, admin /releases). */
  'app_releases.manage': ['super_admin', 'ops_manager'],
  /** See account deletion and data export requests (AP-9; API /v1/admin/privacy-requests). Pilot assumption under B-11. */
  'privacy_requests.view': ['super_admin', 'customer_support'],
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
  // Pilot assumptions (B-11): a second person activates an area; changes to a live area (fees, hours, boundary) go to
  // Finance as fee changes do in the A15 matrix; raising a minimum app version (which locks people out) to a second person.
  'service_area.activate': ['ops_manager', 'super_admin'],
  'service_area.change': ['finance_manager', 'super_admin'],
  'app_release.change': ['ops_manager', 'super_admin'],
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
  '/neighbourhoods': 'service_areas.manage',
  '/releases': 'app_releases.manage',
  '/privacy-requests': 'privacy_requests.view',
};
