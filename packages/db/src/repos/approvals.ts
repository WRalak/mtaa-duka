import { checkDecision, checkerRoles } from '@mtaani/domain';
import type { ApprovalAction, ApprovalStatus, StaffRole } from '@mtaani/schemas';
import { withTx, type Db, type Queryable } from '../pool';
import { recordAudit } from './audit';

export interface ApprovalRow {
  id: string;
  ref: string;
  action: ApprovalAction;
  status: ApprovalStatus;
  reason: string;
  requiredRoles: StaffRole[];
  requestedBy: string;
  requestedAt: string;
  dueAt: string;
  decidedBy: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  payload: Record<string, unknown>;
}

const cols = `id, ref, action, status, reason, required_roles, requested_by, created_at, due_at, decided_by, decision_note, decided_at, payload`;

function map(r: Record<string, unknown>): ApprovalRow {
  return {
    id: r.id as string,
    ref: r.ref as string,
    action: r.action as ApprovalAction,
    status: r.status as ApprovalStatus,
    reason: r.reason as string,
    requiredRoles: parseArray(r.required_roles) as StaffRole[],
    requestedBy: r.requested_by as string,
    requestedAt: (r.created_at as Date).toISOString(),
    dueAt: (r.due_at as Date).toISOString(),
    decidedBy: (r.decided_by as string) ?? null,
    decisionNote: (r.decision_note as string) ?? null,
    decidedAt: r.decided_at ? (r.decided_at as Date).toISOString() : null,
    payload: r.payload as Record<string, unknown>,
  };
}

function parseArray(v: unknown): string[] {
  if (Array.isArray(v)) return v as string[];
  if (typeof v === 'string')
    return v
      .replace(/^\{|\}$/g, '')
      .split(',')
      .filter(Boolean);
  return [];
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

export async function createApproval(db: Db, a: CreateApproval): Promise<ApprovalRow> {
  return withTx(db, async (tx) => {
    const res = await tx.query(
      `insert into public.approval_requests (action, payload, reason, required_roles, requested_by, due_at)
       values ($1, $2, $3, $4::public.staff_role[], $5, now() + make_interval(secs => $6)) returning ${cols}`,
      [a.action, JSON.stringify(a.payload), a.reason, checkerRoles[a.action], a.requestedBy, a.dueInSeconds],
    );
    const row = map(res.rows[0]);
    await recordAudit(tx, {
      actorId: a.requestedBy,
      actorKind: 'staff',
      actorRole: a.requesterRole,
      action: `approval.requested`,
      actionGroup: 'holds_and_approvals',
      transactionType: 'approval',
      transactionRef: row.ref,
      after: { action: a.action, payload: a.payload },
      approvalRef: row.ref,
      requestId: a.requestId ?? null,
    });
    return row;
  });
}

export type ApprovalView =
  'waiting_for_me' | 'pending' | 'escalated' | 'approved' | 'rejected' | 'requested_by_me';

export async function listApprovals(
  q: Queryable,
  view: ApprovalView,
  me: { userId: string; staffRole: StaffRole | null },
  limit = 50,
) {
  let where: string;
  const args: unknown[] = [];
  switch (view) {
    case 'waiting_for_me':
      args.push(me.userId, me.staffRole);
      where = `requested_by <> $1 and ((status = 'pending' and $2::public.staff_role = any(required_roles))
                                     or (status = 'escalated' and $2::public.staff_role = 'super_admin'))`;
      break;
    case 'requested_by_me':
      args.push(me.userId);
      where = 'requested_by = $1';
      break;
    default:
      args.push(view);
      where = 'status = $1::public.approval_status';
  }
  args.push(limit);
  const res = await q.query(
    `select ${cols} from public.approval_requests where ${where} order by created_at desc limit $${args.length}`,
    args,
  );
  return res.rows.map(map);
}

export async function getApproval(q: Queryable, ref: string): Promise<ApprovalRow | null> {
  const res = await q.query(`select ${cols} from public.approval_requests where ref = $1`, [ref]);
  return res.rows[0] ? map(res.rows[0]) : null;
}

export class ApprovalDecisionError extends Error {
  constructor(
    public code: 'SELF_APPROVAL_FORBIDDEN' | 'ROLE_NOT_ALLOWED' | 'APPROVAL_NOT_PENDING' | 'NOT_FOUND',
  ) {
    super(code);
  }
}

/**
 * Approve or reject. The row is locked, the domain rule is checked, and the database CHECK
 * (decided_by <> requested_by) backs it up. Executing the approved action is wired per action in later slices,
 * inside this same transaction.
 */
export async function decideApproval(
  db: Db,
  ref: string,
  decision: 'approved' | 'rejected',
  decider: { userId: string; staffRole: StaffRole | null },
  note: string,
  requestId?: string,
): Promise<ApprovalRow> {
  return withTx(db, async (tx) => {
    const res = await tx.query(`select ${cols} from public.approval_requests where ref = $1 for update`, [
      ref,
    ]);
    if (!res.rows[0]) throw new ApprovalDecisionError('NOT_FOUND');
    const current = map(res.rows[0]);
    const check = checkDecision(current, decider);
    if (!check.ok) throw new ApprovalDecisionError(check.code);
    const upd = await tx.query(
      `update public.approval_requests set status = $2, decided_by = $3, decision_note = $4, decided_at = now()
        where ref = $1 returning ${cols}`,
      [ref, decision, decider.userId, note],
    );
    const row = map(upd.rows[0]);
    await recordAudit(tx, {
      actorId: decider.userId,
      actorKind: 'staff',
      actorRole: decider.staffRole,
      action: `approval.${decision}`,
      actionGroup: 'holds_and_approvals',
      transactionType: 'approval',
      transactionRef: ref,
      before: { status: current.status },
      after: { status: decision, note },
      approvalRef: ref,
      requestId: requestId ?? null,
    });
    return row;
  });
}

/** Past-due pending requests move to Super admins. Nothing is approved, released or executed by this. */
export async function escalateOverdue(db: Db, now = new Date()): Promise<string[]> {
  return withTx(db, async (tx) => {
    const res = await tx.query<{ ref: string }>(
      `update public.approval_requests set status = 'escalated', escalated_at = $1
        where status = 'pending' and due_at <= $1 returning ref`,
      [now],
    );
    for (const { ref } of res.rows) {
      await recordAudit(tx, {
        actorId: null,
        actorKind: 'system',
        action: 'approval.escalated',
        actionGroup: 'holds_and_approvals',
        transactionType: 'approval',
        transactionRef: ref,
        after: { status: 'escalated', to: 'super_admin' },
        approvalRef: ref,
      });
    }
    return res.rows.map((r) => r.ref);
  });
}
