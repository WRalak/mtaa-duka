import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors';
import type { Logger } from '../logging/logger';
import { captureError } from '../logging/monitoring';

export const notFound: RequestHandler = (_req, _res, next) => next(new AppError('NOT_FOUND'));

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, req, res, _next) => {
    let e: AppError;
    if (err instanceof AppError) e = err;
    else if (err instanceof ZodError) {
      e = new AppError('VALIDATION_FAILED', 'Some details are missing or not valid.', {
        issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    } else if (err?.type === 'entity.parse.failed')
      e = new AppError('VALIDATION_FAILED', 'The request body is not valid JSON.');
    else {
      logger.error(
        { requestId: req.id, err: { message: err?.message, stack: err?.stack } },
        'unhandled error',
      );
      captureError(err, { requestId: req.id });
      e = new AppError('INTERNAL');
    }
    res
      .status(e.status)
      .json({
        error: {
          code: e.code,
          message: e.message,
          requestId: req.id,
          ...(e.details ? { details: e.details } : {}),
        },
      });
  };
}
