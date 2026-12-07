import type { AppRole } from '@mtaani/types';
import { withUserScope, type Db, type Queryable } from '../../database/db';

export interface ProfileRow {
  id: string;
  phone_e164: string | null;
  full_name: string | null;
  locale: 'en' | 'sw';
  data_saver: boolean;
  sms_updates: boolean;
}

/** Reads the caller's own profile through Postgres RLS (as the user), not with API privileges. */
export async function findOwnProfile(db: Db, claims: Record<string, unknown>, userId: string): Promise<ProfileRow | null> {
  return withUserScope(db, claims, async (tx) => {
    const p = await tx.query<ProfileRow>('select id, phone_e164, full_name, locale, data_saver, sms_updates from public.profiles where id = $1', [userId]);
    return p.rows[0] ?? null;
  });
}

/** Updates only the preference columns clients may change, under the user's RLS scope. */
export async function updateOwnProfile(db: Db, claims: Record<string, unknown>, userId: string, patch: Partial<Pick<ProfileRow, 'full_name' | 'locale' | 'data_saver' | 'sms_updates'>>) {
  const cols = Object.keys(patch) as (keyof typeof patch)[];
  if (!cols.length) return;
  await withUserScope(db, claims, (tx) =>
    tx.query(`update public.profiles set ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')} where id = $1`, [userId, ...cols.map((c) => patch[c])]),
  );
}

export async function upsertProfile(q: Queryable, userId: string, phone: string | null) {
  await q.query(
    `insert into public.profiles (id, phone_e164) values ($1, $2)
     on conflict (id) do update set phone_e164 = coalesce(public.profiles.phone_e164, excluded.phone_e164)`,
    [userId, phone],
  );
}

export async function grantRole(q: Queryable, userId: string, role: AppRole) {
  await q.query('insert into public.user_roles (user_id, role) values ($1, $2) on conflict do nothing', [userId, role]);
}

export async function recordConsent(q: Queryable, userId: string, kind: string, version: string, granted: boolean, ip: string | null) {
  await q.query('insert into public.consents (user_id, kind, version, granted, ip) values ($1, $2, $3, $4, $5)', [userId, kind, version, granted, ip]);
}

export async function profilePhoneOwner(q: Queryable, phone: string): Promise<string | null> {
  const r = await q.query<{ id: string }>(`select id from public.profiles where phone_e164 = $1 and status <> 'deleted'`, [phone]);
  return r.rows[0]?.id ?? null;
}

export async function profilePhone(q: Queryable, userId: string): Promise<string | null> {
  const r = await q.query<{ phone_e164: string | null }>('select phone_e164 from public.profiles where id = $1', [userId]);
  return r.rows[0]?.phone_e164 ?? null;
}

export async function setProfilePhone(q: Queryable, userId: string, phone: string) {
  await q.query('update public.profiles set phone_e164 = $2 where id = $1', [userId, phone]);
}
