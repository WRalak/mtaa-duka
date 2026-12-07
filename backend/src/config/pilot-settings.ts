import type { Queryable } from '../database/db';

/** Published value of a config key (global scope unless given). Throws if missing: no hidden code defaults. */
export async function getConfig<T>(
  q: Queryable,
  key: string,
  scope: { type: 'global' | 'neighbourhood' | 'category'; id?: string } = { type: 'global' },
): Promise<{ value: T; version: number; label: string }> {
  const res = await q.query(
    `select value, version, label from public.config_values
      where key = $1 and scope_type = $2 and scope_id is not distinct from $3 and status = 'published'`,
    [key, scope.type, scope.id ?? null],
  );
  const row = res.rows[0];
  if (!row) throw new Error(`config ${key} is not published`);
  return { value: row.value as T, version: row.version, label: row.label };
}
