import type { ApprovalAction, ApprovalStatus, StaffRole } from '@mtaani/types';
import type { Queryable } from '../../database/db';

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

function parseArray(v: unknown): string[] {
  if (Array.isArray(v)) return v as string[];
  if (typeof v === 'string') return v.replace(/^\{|\}$/g, '').split(',').filter(Boolean);
  return [];
}

function map(r: Record<string, unknown>): ApprovalRow {
  return {
    id: r.id as string, ref: r.ref as string, action: r.action as ApprovalAction, status: r.status as ApprovalStatus,
    reason: r.reason as string, requiredRoles: parseArray(r.required_roles) as StaffRole[], requestedBy: r.requested_by as string,
    requestedAt: (r.created_at as Date).toISOString(), dueAt: (r.due_at as Date).toISOString(),
    decidedBy: (r.decided_by as string) ?? null, decisionNote: (r.decision_note as string) ?? null,
    decidedAt: r.decided_at ? (r.decided_at as Date).toISOString() : null, payload: r.payload as Record<string, unknown>,
  };
}

export async function insertApproval(q: Queryable, a: { action: ApprovalAction; payload: Record<string, unknown>; reason: string; requiredRoles: readonly StaffRole[]; requestedBy: string; dueInSeconds: number }): Promise<ApprovalRow> {
  const res = await q.query(
    `insert into public.approval_requests (action, payload, reason, required_roles, requested_by, due_at)
     values ($1, $2, $3, $4::public.staff_role[], $5, now() + make_interval(secs => $6)) returning ${cols}`,
    [a.action, JSON.stringify(a.payload), a.reason, a.requiredRoles, a.requestedBy, a.dueInSeconds],
  );
  return map(res.rows[0]);
}

export async function findApproval(q: Queryable, ref: string, opts: { forUpdate?: boolean } = {}): Promise<ApprovalRow | null> {
  const res = await q.query(`select ${cols} from public.approval_requests where ref = $1${opts.forUpdate ? ' for update' : ''}`, [ref]);
  return res.rows[0] ? map(res.rows[0]) : null;
}

export async function setDecision(q: Queryable, ref: string, status: 'approved' | 'rejected', decidedBy: string, note: string): Promise<ApprovalRow> {
  const res = await q.query(
    `update public.approval_requests set status = $2, decided_by = $3, decision_note = $4, decided_at = now() where ref = $1 returning ${cols}`,
    [ref, status, decidedBy, note],
  );
  return map(res.rows[0]);
}

export type ApprovalView = 'waiting_for_me' | 'pending' | 'escalated' | 'approved' | 'rejected' | 'requested_by_me';

export async function listApprovals(q: Queryable, view: ApprovalView, me: { userId: string; staffRole: StaffRole | null }, limit = 50): Promise<ApprovalRow[]> {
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
  const res = await q.query(`select ${cols} from public.approval_requests where ${where} order by created_at desc limit $${args.length}`, args);
  return res.rows.map(map);
}

/** Calls the shared SQL function (infrastructure/supabase/schema/functions/escalate_overdue_approvals.sql), also used by the worker. */
export async function escalateOverdue(q: Queryable, now = new Date()): Promise<string[]> {
  const res = await q.query<{ ref: string }>('select public.escalate_overdue_approvals($1) as ref', [now]);
  return res.rows.map((r) => r.ref);
}
