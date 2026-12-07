import { HEADERS } from '@mtaani/constants';
import type { RequestHandler } from 'express';

/** Every response says which build answered it (`1.2.0+abc1234`), so a deploy can be verified from outside. */
export function releaseHeader(release: string): RequestHandler {
  return (_req, res, next) => {
    res.setHeader(HEADERS.serverVersion, release);
    next();
  };
}
