import type { Queryable } from '../../database/db';

export interface AuditRecord {
  actorId: string | null;
  actorKind: 'staff' | 'system' | 'user';
  actorRole?: string | null;
  action: string;
  actionGroup: string;
  accountType?: string | null;
  accountId?: string | null;
  transactionType?: string | null;
  transactionRef?: string | null;
  before?: unknown;
  after?: unknown;
  approvalRef?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
}

export interface AuditFilter {
  from?: string;
  to?: string;
  actor?: string;
  action?: string;
  actionGroup?: string;
  accountType?: string;
  accountId?: string;
  transaction?: string;
  cursor?: number;
  limit: number;
}

/** Append one entry. The database chains it to the previous entry and refuses any later change. */
export async function recordAudit(q: Queryable, r: AuditRecord): Promise<number> {
  const res = await q.query<{ id: number }>(
    `insert into public.audit_log (actor_id, actor_kind, actor_role, action, action_group, account_type, account_id,
       transaction_type, transaction_ref, before, after, approval_ref, ip, user_agent, request_id)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
    [
      r.actorId,
      r.actorKind,
      r.actorRole ?? null,
      r.action,
      r.actionGroup,
      r.accountType ?? null,
      r.accountId ?? null,
      r.transactionType ?? null,
      r.transactionRef ?? null,
      json(r.before),
      json(r.after),
      r.approvalRef ?? null,
      r.ip ?? null,
      r.userAgent ?? null,
      r.requestId ?? null,
    ],
  );
  return res.rows[0]!.id;
}

function json(v: unknown): string | null {
  return v === undefined || v === null ? null : JSON.stringify(v);
}

/** A18 filters: date, administrator, action, account, transaction. Newest first, cursor = last id seen. */
export async function queryAudit(q: Queryable, f: AuditFilter) {
  const where: string[] = [];
  const args: unknown[] = [];
  const add = (sql: string, v: unknown) => {
    args.push(v);
    where.push(sql.replace('?', `$${args.length}`));
  };
  if (f.from) add('at >= ?', f.from);
  if (f.to) add('at <= ?', f.to);
  if (f.actor) add('actor_id::text = ?', f.actor);
  if (f.action) add('action = ?', f.action);
  if (f.actionGroup) add('action_group = ?', f.actionGroup);
  if (f.accountType) add('account_type = ?', f.accountType);
  if (f.accountId) add('account_id = ?', f.accountId);
  if (f.transaction) add('transaction_ref = ?', f.transaction);
  if (f.cursor) add('id < ?', f.cursor);
  args.push(f.limit);
  const res = await q.query(
    `select id, at, actor_id, actor_kind, actor_role, action, action_group, account_type, account_id, transaction_ref,
            before, after, approval_ref, request_id
       from public.audit_log ${where.length ? 'where ' + where.join(' and ') : ''}
      order by id desc limit $${args.length}`,
    args,
  );
  return res.rows.map((r) => ({
    id: r.id as number,
    at: (r.at as Date).toISOString(),
    actorId: r.actor_id,
    actorKind: r.actor_kind,
    actorRole: r.actor_role,
    action: r.action,
    actionGroup: r.action_group,
    accountType: r.account_type,
    accountId: r.account_id,
    transactionRef: r.transaction_ref,
    before: r.before,
    after: r.after,
    approvalRef: r.approval_ref,
    requestId: r.request_id,
  }));
}

/** Recompute the hash chain. Returns the id of the first broken entry, or null when intact. */
export async function verifyAuditChain(q: Queryable): Promise<number | null> {
  const res = await q.query<{ id: number }>(
    `select id from (
       select a.id, a.hash, a.prev_hash, app.audit_row_digest(a) as expected,
              lag(a.hash) over (order by a.id) as previous
         from public.audit_log a) t
      where hash <> expected or prev_hash is distinct from previous
      order by id limit 1`,
  );
  return res.rows[0]?.id ?? null;
}
