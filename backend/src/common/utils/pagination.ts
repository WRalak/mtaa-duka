import { AppError } from '../errors';

/**
 * Keyset ("cursor") pagination for every list endpoint.
 *
 * - Lists are ordered by a unique key, newest first, e.g. `(created_at, id)`. The next page continues strictly after
 *   the last row, so rows inserted meanwhile never shift or duplicate a page (unlike OFFSET), and each page is one
 *   index range scan however deep the client pages.
 * - The cursor is opaque to clients: base64url of the key values. Clients pass back `nextCursor` as `cursor`;
 *   `nextCursor: null` means the end.
 * - Key values travel as Postgres text (e.g. `created_at::text` keeps microseconds that a JS Date would drop).
 * - Repositories fetch `limit + 1` rows and hand them to `toPage`: the extra row only tells whether a next page exists.
 */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

const MAX_CURSOR_LENGTH = 512;

export function encodeCursor(key: readonly string[]): string {
  return Buffer.from(JSON.stringify(key), 'utf8').toString('base64url');
}

/** Decodes a client cursor with `arity` key parts; anything else is a validation error, never a server error. */
export function decodeCursor(cursor: string | undefined, arity: number): string[] | null {
  if (cursor === undefined || cursor === '') return null;
  const invalid = () => new AppError('VALIDATION_FAILED', 'Invalid cursor. Start again from the first page.', { field: 'cursor' });
  if (cursor.length > MAX_CURSOR_LENGTH || !/^[A-Za-z0-9_-]+$/.test(cursor)) throw invalid();
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw invalid();
  }
  if (!Array.isArray(parsed) || parsed.length !== arity || !parsed.every((p) => typeof p === 'string' && p.length > 0)) throw invalid();
  return parsed as string[];
}

/** `rows` were fetched with `limit + 1`; `keyOf` returns the ordering key of a row (as text). */
export function toPage<T>(rows: T[], limit: number, keyOf: (row: T) => readonly string[]): Page<T> {
  const items = rows.slice(0, limit);
  const last = items[items.length - 1];
  return { items, nextCursor: rows.length > limit && last ? encodeCursor(keyOf(last)) : null };
}
