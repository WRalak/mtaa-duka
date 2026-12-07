import type { RequestHandler } from 'express';
import type { z } from 'zod';

/**
 * Validates body/query/params with Zod schemas from @mtaani/validation and stores the parsed result on
 * `res.locals.input`. Failures become VALIDATION_FAILED through the error handler.
 */
export function validate(schemas: { body?: z.ZodType; query?: z.ZodType; params?: z.ZodType }): RequestHandler {
  return (req, res, next) => {
    res.locals.input = {
      body: schemas.body ? schemas.body.parse(req.body) : undefined,
      query: schemas.query ? schemas.query.parse(req.query) : undefined,
      params: schemas.params ? schemas.params.parse(req.params) : undefined,
    };
    next();
  };
}
