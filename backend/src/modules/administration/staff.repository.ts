import type { StaffRole } from '@mtaani/types';
import type { Queryable } from '../../database/db';

export interface StaffRow {
  userId: string;
  fullName: string | null;
  email: string | null;
  role: StaffRole;
  region: string | null;
  status: 'invited' | 'active' | 'suspended' | 'deactivated';
  mfaEnrolledAt: string | null;
  invitedAt: string | null;
  activatedAt: string | null;
}

const iso = (d: unknown) => (d instanceof Date ? d.toISOString() : null);
const cols = 'user_id, full_name, email::text as email, staff_role, region_scope, status, mfa_enrolled_at, invited_at, activated_at';
const map = (r: Record<string, unknown>): StaffRow => ({
  userId: r.user_id as string, fullName: (r.full_name as string) ?? null, email: (r.email as string) ?? null, role: r.staff_role as StaffRole,
  region: (r.region_scope as string) ?? null, status: r.status as StaffRow['status'], mfaEnrolledAt: iso(r.mfa_enrolled_at), invitedAt: iso(r.invited_at), activatedAt: iso(r.activated_at),
});

export async function listStaff(q: Queryable, status?: StaffRow['status']): Promise<StaffRow[]> {
  const r = await q.query(`select ${cols} from public.staff_members ${status ? 'where status = $1' : ''} order by coalesce(activated_at, invited_at, created_at) desc`, status ? [status] : []);
  return r.rows.map(map);
}

export async function findStaff(q: Queryable, userId: string, opts: { forUpdate?: boolean } = {}): Promise<StaffRow | null> {
  const r = await q.query(`select ${cols} from public.staff_members where user_id = $1${opts.forUpdate ? ' for update' : ''}`, [userId]);
  return r.rows[0] ? map(r.rows[0]) : null;
}

export async function findStaffByEmail(q: Queryable, email: string): Promise<StaffRow | null> {
  const r = await q.query(`select ${cols} from public.staff_members where email = $1 and status <> 'deactivated'`, [email]);
  return r.rows[0] ? map(r.rows[0]) : null;
}

export async function insertInvitedStaff(q: Queryable, s: { userId: string; fullName: string; email: string; role: StaffRole; region: string; invitedBy: string }): Promise<StaffRow> {
  const r = await q.query(
    `insert into public.staff_members (user_id, staff_role, region_scope, status, email, full_name, invited_by, invited_at)
     values ($1, $2, $3, 'invited', $4, $5, $6, now())
     on conflict (user_id) do update set staff_role = excluded.staff_role, region_scope = excluded.region_scope, status = 'invited',
       email = excluded.email, full_name = excluded.full_name, invited_by = excluded.invited_by, invited_at = now(), activated_at = null, mfa_enrolled_at = null
     returning ${cols}`,
    [s.userId, s.role, s.region, s.email, s.fullName, s.invitedBy],
  );
  await q.query(`insert into public.user_roles (user_id, role) values ($1, 'staff') on conflict do nothing`, [s.userId]);
  return map(r.rows[0]);
}

export async function setStaffStatus(q: Queryable, userId: string, status: StaffRow['status'], extra: { activated?: boolean; mfaEnrolled?: boolean | null } = {}) {
  await q.query(
    `update public.staff_members set status = $2,
       activated_at = case when $3 then now() else activated_at end,
       mfa_enrolled_at = case when $4::boolean is null then mfa_enrolled_at when $4 then now() else null end
     where user_id = $1`,
    [userId, status, extra.activated ?? false, extra.mfaEnrolled ?? null],
  );
}

export async function listSessions(q: Queryable, userId: string) {
  const r = await q.query(
    `select id, user_agent, host(ip) as ip, created_at, coalesce(refreshed_at::timestamptz, updated_at) as last_active
       from auth.sessions where user_id = $1 and (not_after is null or not_after > now()) order by created_at desc`,
    [userId],
  );
  return r.rows.map((s) => ({ id: s.id as string, userAgent: (s.user_agent as string) ?? null, ip: (s.ip as string) ?? null, createdAt: iso(s.created_at)!, lastActiveAt: iso(s.last_active) }));
}

export async function deleteSessions(q: Queryable, userId: string, opts: { only?: string; except?: string | null }) {
  const r = await q.query(
    `delete from auth.sessions where user_id = $1 and ($2::uuid is null or id = $2) and ($3::uuid is null or id <> $3)`,
    [userId, opts.only ?? null, opts.except ?? null],
  );
  return r.rowCount ?? 0;
}

export async function recentSignIns(q: Queryable, userId: string) {
  const r = await q.query(
    `select created_at, payload ->> 'action' as action, nullif(ip_address, '') as ip
       from auth.audit_log_entries where payload ->> 'actor_id' = $1::text order by created_at desc limit 20`,
    [userId],
  );
  return r.rows.map((e) => ({ at: iso(e.created_at)!, action: (e.action as string) ?? 'unknown', ip: (e.ip as string) ?? null }));
}
