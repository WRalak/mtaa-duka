import { CHECKER_ROLES, deciderRoles } from '@mtaani/permissions';
import type { ApprovalAction, ApprovalStatus, StaffRole } from '@mtaani/types';

/** Who may approve each action: the shared list in @mtaani/permissions (also used by the admin dashboard). */
export const checkerRoles = CHECKER_ROLES;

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
  const allowed = deciderRoles(approval.action, approval.status);
  if (!decider.staffRole || !allowed.includes(decider.staffRole))
    return { ok: false, code: 'ROLE_NOT_ALLOWED' };
  return { ok: true };
}
