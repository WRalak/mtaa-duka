import type { Queryable } from '../pool';

export type IdempotencyBegin =
  | { state: 'new' }
  | { state: 'replay'; status: number; body: unknown }
  | { state: 'in_progress' }
  | { state: 'mismatch' };

/** Reserve a key. Same key + same request → replay the stored response; different request → mismatch. */
export async function beginIdempotent(
  q: Queryable,
  userId: string,
  route: string,
  key: string,
  requestHash: string,
): Promise<IdempotencyBegin> {
  const ins = await q.query(
    `insert into public.idempotency_keys (user_id, route, key, request_hash) values ($1, $2, $3, $4)
     on conflict (user_id, route, key) do nothing returning key`,
    [userId, route, key, requestHash],
  );
  if (ins.rowCount === 1) return { state: 'new' };
  const ex = await q.query(
    `select request_hash, status, response_status, response_body from public.idempotency_keys where user_id = $1 and route = $2 and key = $3`,
    [userId, route, key],
  );
  const row = ex.rows[0];
  if (!row) return { state: 'new' };
  if (row.request_hash !== requestHash) return { state: 'mismatch' };
  if (row.status !== 'completed') return { state: 'in_progress' };
  return { state: 'replay', status: row.response_status, body: row.response_body };
}

export async function completeIdempotent(
  q: Queryable,
  userId: string,
  route: string,
  key: string,
  status: number,
  body: unknown,
): Promise<void> {
  await q.query(
    `update public.idempotency_keys set status = 'completed', response_status = $4, response_body = $5
      where user_id = $1 and route = $2 and key = $3`,
    [userId, route, key, status, JSON.stringify(body ?? null)],
  );
}

/** A failed request releases its key so the client may retry with the same key. */
export async function releaseIdempotent(
  q: Queryable,
  userId: string,
  route: string,
  key: string,
): Promise<void> {
  await q.query(
    `delete from public.idempotency_keys where user_id = $1 and route = $2 and key = $3 and status = 'in_progress'`,
    [userId, route, key],
  );
}
