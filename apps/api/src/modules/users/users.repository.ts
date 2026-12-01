import { withUserScope, type Db } from '../../lib/db';

/** Reads the caller's own profile through Postgres RLS (as the user), not with API privileges. */
export async function findOwnProfile(db: Db, claims: Record<string, unknown>, userId: string) {
  return withUserScope(db, claims, async (tx) => {
    const p = await tx.query<{ full_name: string | null; locale: 'en' | 'sw'; phone_e164: string | null }>(
      'select full_name, locale, phone_e164 from public.profiles where id = $1', [userId]);
    return p.rows[0] ?? null;
  });
}
