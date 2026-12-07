import type { ApprovalAction, StaffRole } from '@mtaani/types';
import { withTx, type Db, type Queryable } from '../../database/db';
import { recordAudit } from '../audit-logs/audit.repository';
import { checkDecision, checkerRoles } from './approvals.policy';
import { escalateOverdue, findApproval, insertApproval, listApprovals, setDecision, type ApprovalRow, type ApprovalView } from './approvals.repository';

export class ApprovalDecisionError extends Error {
  constructor(public code: 'SELF_APPROVAL_FORBIDDEN' | 'ROLE_NOT_ALLOWED' | 'APPROVAL_NOT_PENDING' | 'NOT_FOUND') {
    super(code);
  }
}

export interface CreateApproval {
  action: ApprovalAction;
  payload: Record<string, unknown>;
  reason: string;
  requestedBy: string;
  requesterRole: StaffRole | null;
  dueInSeconds: number;
  requestId?: string;
}

/** Maker side (D-6): the sensitive action is NOT executed; a request is created for a different, authorised checker. */
export async function requestApproval(db: Db, a: CreateApproval): Promise<ApprovalRow> {
  return withTx(db, async (tx) => {
    const row = await insertApproval(tx, { ...a, requiredRoles: checkerRoles[a.action] });
    await recordAudit(tx, {
      actorId: a.requestedBy, actorKind: 'staff', actorRole: a.requesterRole, action: 'approval.requested', actionGroup: 'holds_and_approvals',
      transactionType: 'approval', transactionRef: row.ref, after: { action: a.action, payload: a.payload }, approvalRef: row.ref, requestId: a.requestId ?? null,
    });
    return row;
  });
}

/**
 * Checker side. Row locked; policy checked; the database CHECK (decided_by <> requested_by) backs it up.
 * Each action's execution is added here, in the same transaction, by the slice that owns the action.
 */
export async function decideApproval(
  db: Db, ref: string, decision: 'approved' | 'rejected', decider: { userId: string; staffRole: StaffRole | null }, note: string, requestId?: string,
  execute?: (tx: Queryable, approval: ApprovalRow) => Promise<void>,
): Promise<ApprovalRow> {
  return withTx(db, async (tx) => {
    const current = await findApproval(tx, ref, { forUpdate: true });
    if (!current) throw new ApprovalDecisionError('NOT_FOUND');
    const check = checkDecision(current, decider);
    if (!check.ok) throw new ApprovalDecisionError(check.code);
    const row = await setDecision(tx, ref, decision, decider.userId, note);
    // Approval and the action it authorises commit together, or not at all.
    if (decision === 'approved' && execute) await execute(tx, row);
    await recordAudit(tx, {
      actorId: decider.userId, actorKind: 'staff', actorRole: decider.staffRole, action: `approval.${decision}`, actionGroup: 'holds_and_approvals',
      transactionType: 'approval', transactionRef: ref, before: { status: current.status }, after: { status: decision, note }, approvalRef: ref, requestId: requestId ?? null,
    });
    return row;
  });
}

export { escalateOverdue, findApproval as getApproval, listApprovals, type ApprovalRow, type ApprovalView };
