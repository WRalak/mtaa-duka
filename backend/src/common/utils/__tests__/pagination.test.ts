import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../errors';
import { decodeCursor, encodeCursor, toPage } from '../pagination';

describe('cursor pagination', () => {
  it('round-trips any key', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ minLength: 1, maxLength: 60 }), { minLength: 1, maxLength: 3 }), (key) => {
        expect(decodeCursor(encodeCursor(key), key.length)).toEqual(key);
      }),
    );
  });

  it('no cursor means the first page', () => {
    expect(decodeCursor(undefined, 2)).toBeNull();
    expect(decodeCursor('', 2)).toBeNull();
  });

  it('a tampered, foreign or oversized cursor is a 400, not a 500', () => {
    const bad = [
      'not base64!',
      Buffer.from('{"a":1}').toString('base64url'),
      encodeCursor(['only-one']),
      Buffer.from(JSON.stringify(['a', 2])).toString('base64url'),
      Buffer.from(JSON.stringify(['a', ''])).toString('base64url'),
      'A'.repeat(600),
    ];
    for (const c of bad) {
      const err = (() => {
        try {
          decodeCursor(c, 2);
        } catch (e) {
          return e;
        }
      })();
      expect(err, c).toBeInstanceOf(AppError);
      expect((err as AppError).status).toBe(400);
    }
  });

  it('nextCursor only when a further row exists, pointing at the last returned row', () => {
    const rows = [{ k: 'a' }, { k: 'b' }, { k: 'c' }];
    const page = toPage(rows, 2, (r) => [r.k]);
    expect(page.items).toEqual([{ k: 'a' }, { k: 'b' }]);
    expect(decodeCursor(page.nextCursor!, 1)).toEqual(['b']);
    expect(toPage(rows.slice(0, 2), 2, (r) => [r.k]).nextCursor).toBeNull();
    expect(toPage([], 2, (r: { k: string }) => [r.k])).toEqual({ items: [], nextCursor: null });
  });
});
