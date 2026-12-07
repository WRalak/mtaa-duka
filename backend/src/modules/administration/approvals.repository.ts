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

export interface ApprovalListOptions {
  limit?: number;
  /** Decoded cursor: [created_at as Postgres text, id] of the last row of the previous page. */
  after?: readonly string[] | null;
  action?: ApprovalAction;
}

/** Newest first, keyset-paginated on (created_at, id). Returns up to `limit + 1` rows; see common/utils/pagination. */
export async function listApprovals(
  q: Queryable,
  view: ApprovalView,
  me: { userId: string; staffRole: StaffRole | null },
  opts: ApprovalListOptions = {},
): Promise<(ApprovalRow & { cursorKey: [string, string] })[]> {
  const limit = opts.limit ?? 50;
  const args: unknown[] = [];
  const conds: string[] = [];
  const arg = (v: unknown) => `$${args.push(v)}`;
  switch (view) {
    case 'waiting_for_me': {
      const uid = arg(me.userId);
      const role = arg(me.staffRole);
      conds.push(`requested_by <> ${uid} and ((status = 'pending' and ${role}::public.staff_role = any(required_roles))
                                     or (status = 'escalated' and ${role}::public.staff_role = 'super_admin'))`);
      break;
    }
    case 'requested_by_me':
      conds.push(`requested_by = ${arg(me.userId)}`);
      break;
    default:
      conds.push(`status = ${arg(view)}::public.approval_status`);
  }
  if (opts.action) conds.push(`action = ${arg(opts.action)}::public.approval_action`);
  if (opts.after) conds.push(`(created_at, id) < (${arg(opts.after[0])}::timestamptz, ${arg(opts.after[1])}::uuid)`);
  const res = await q.query(
    `select ${cols}, created_at::text as cursor_ts from public.approval_requests
     where ${conds.map((c) => `(${c})`).join(' and ')} order by created_at desc, id desc limit ${arg(limit + 1)}`,
    args,
  );
  return res.rows.map((r) => ({ ...map(r), cursorKey: [r.cursor_ts as string, r.id as string] }));
}

/** Calls the shared SQL function (supabase/schema/functions/escalate_overdue_approvals.sql), also used by the worker. */
export async function escalateOverdue(q: Queryable, now = new Date()): Promise<string[]> {
  const res = await q.query<{ ref: string }>('select public.escalate_overdue_approvals($1) as ref', [now]);
  return res.rows.map((r) => r.ref);
}
