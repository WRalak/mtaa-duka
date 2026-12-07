import { HEADERS } from '@mtaani/constants';
import { createHash } from 'node:crypto';
import type { Db } from '../../database/db';
import { beginIdempotent, completeIdempotent, releaseIdempotent } from '../../database/idempotency-store';
import type { RequestHandler } from 'express';
import { AppError } from '../errors';

/**
 * Required on money, claim and payout endpoints. Same key + same body → the stored response is replayed;
 * same key + different body → 409 IDEMPOTENCY_KEY_REUSED. Failed requests release the key for retry.
 */
export function idempotent(db: Db): RequestHandler {
  return async (req, res, next) => {
    const key = req.header(HEADERS.idempotencyKey);
    if (!key || key.length < 8 || key.length > 200)
      return next(
        new AppError('IDEMPOTENCY_KEY_REQUIRED', 'Send an Idempotency-Key header (8–200 characters).'),
      );
    if (!req.auth) return next(new AppError('UNAUTHENTICATED'));
    const route = `${req.method} ${req.baseUrl}${req.route?.path ?? req.path}`;
    const hash = createHash('sha256')
      .update(JSON.stringify({ params: req.params, body: req.body ?? null }))
      .digest('hex');
    const userId = req.auth.userId;
    const begun = await beginIdempotent(db, userId, route, key, hash);
    if (begun.state === 'mismatch')
      return next(
        new AppError(
          'IDEMPOTENCY_KEY_REUSED',
          'This Idempotency-Key was already used with a different request.',
        ),
      );
    if (begun.state === 'in_progress')
      return next(new AppError('IDEMPOTENCY_IN_PROGRESS', 'The same request is still being processed.'));
    if (begun.state === 'replay') {
      res.setHeader('idempotent-replayed', 'true');
      return res.status(begun.status).json(begun.body);
    }
    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      const status = res.statusCode;
      const store =
        status < 500
          ? completeIdempotent(db, userId, route, key, status, body)
          : releaseIdempotent(db, userId, route, key);
      store.then(
        () => originalJson(body),
        (err) => next(err),
      );
      return res;
    };
    next();
  };
}
