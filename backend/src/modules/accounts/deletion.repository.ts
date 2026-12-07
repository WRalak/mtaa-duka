import type { Queryable } from '../../database/db';

export interface DeletionRow {
  id: string;
  userId: string;
  app: 'customer' | 'shop' | 'rider';
  status: 'scheduled' | 'cancelled' | 'processing' | 'completed' | 'failed';
  requestedAt: Date;
  scheduledFor: Date;
  cancelledAt: Date | null;
  completedAt: Date | null;
  attempts: number;
}

const COLS = `id, user_id as "userId", app, status, requested_at as "requestedAt", scheduled_for as "scheduledFor",
  cancelled_at as "cancelledAt", completed_at as "completedAt", attempts`;

export async function latestForUser(q: Queryable, userId: string): Promise<DeletionRow | null> {
  const r = await q.query<DeletionRow>(`select ${COLS} from public.account_deletion_requests where user_id = $1 order by requested_at desc limit 1`, [userId]);
  return r.rows[0] ?? null;
}

export async function openForUser(q: Queryable, userId: string, opts: { forUpdate?: boolean } = {}): Promise<DeletionRow | null> {
  const r = await q.query<DeletionRow>(
    `select ${COLS} from public.account_deletion_requests where user_id = $1 and status in ('scheduled', 'processing', 'failed')
      order by requested_at desc limit 1 ${opts.forUpdate ? 'for update' : ''}`,
    [userId],
  );
  return r.rows[0] ?? null;
}

export async function insertRequest(q: Queryable, userId: string, app: string, reason: string | null, graceDays: number): Promise<DeletionRow> {
  const r = await q.query<DeletionRow>(
    `insert into public.account_deletion_requests (user_id, app, reason, scheduled_for)
     values ($1, $2, $3, now() + make_interval(days => $4)) returning ${COLS}`,
    [userId, app, reason, graceDays],
  );
  return r.rows[0]!;
}

export async function cancel(q: Queryable, id: string) {
  await q.query(`update public.account_deletion_requests set status = 'cancelled', cancelled_at = now() where id = $1`, [id]);
}

/** Due requests, locked so several API instances never process the same one. */
export async function claimDue(q: Queryable, now: Date, limit: number, maxAttempts: number): Promise<DeletionRow[]> {
  const r = await q.query<DeletionRow>(
    `update public.account_deletion_requests d set status = 'processing', started_at = coalesce(started_at, now()), attempts = attempts + 1
      where d.id in (select id from public.account_deletion_requests
                      where status in ('scheduled', 'failed') and scheduled_for <= $1 and attempts < $3
                      order by scheduled_for limit $2 for update skip locked)
      returning ${COLS}`,
    [now, limit, maxAttempts],
  );
  return r.rows;
}

/** Deletes or anonymises the person's own data. Idempotent: safe to run again after a failure. */
export async function erasePersonalData(q: Queryable, userId: string) {
  await q.query(
    `update public.profiles set phone_e164 = null, full_name = null, locale = 'en', data_saver = false, sms_updates = false, status = 'deleted'
      where id = $1`,
    [userId],
  );
  await q.query('delete from public.user_roles where user_id = $1', [userId]);
  await q.query('delete from public.service_area_waitlist where user_id = $1', [userId]);
}

export async function complete(q: Queryable, id: string, retained: unknown) {
  await q.query(
    `update public.account_deletion_requests set status = 'completed', completed_at = now(), failure_reason = null, retained = $2::jsonb where id = $1`,
    [id, JSON.stringify(retained)],
  );
}

export async function fail(q: Queryable, id: string, reason: string) {
  await q.query(`update public.account_deletion_requests set status = 'failed', failure_reason = left($2, 500) where id = $1`, [id, reason]);
}

export async function phoneOf(q: Queryable, userId: string): Promise<string | null> {
  const r = await q.query<{ phone: string | null }>(`select phone_e164 as phone from public.profiles where id = $1 and status <> 'deleted'`, [userId]);
  return r.rows[0]?.phone ?? null;
}

export async function listPrivacyRequests(q: Queryable, limit: number) {
  const r = await q.query(
    `select * from (
       select 'deletion' as kind, id::text, user_id as "userId", app, status, requested_at as "requestedAt", scheduled_for as "scheduledFor", completed_at as "completedAt"
         from public.account_deletion_requests
       union all
       select 'export', id::text, user_id, app, 'delivered', created_at, null, created_at from public.data_export_requests
     ) x order by "requestedAt" desc limit $1`,
    [limit],
  );
  return r.rows as { kind: 'deletion' | 'export'; id: string; userId: string; app: string; status: string; requestedAt: Date; scheduledFor: Date | null; completedAt: Date | null }[];
}
