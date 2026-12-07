import { HEADERS } from '@mtaani/constants';
import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { Logger } from '../logging/logger';

const safeId = /^[A-Za-z0-9._-]{8,100}$/;

export function requestContext(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const incoming = req.header(HEADERS.requestId);
    req.id = incoming && safeId.test(incoming) ? incoming : `req_${randomUUID()}`;
    res.setHeader(HEADERS.requestId, req.id);
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      logger.info(
        {
          requestId: req.id,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          ms: Number(process.hrtime.bigint() - started) / 1e6,
          userId: req.auth?.userId,
        },
        'request',
      );
    });
    next();
  };
}
