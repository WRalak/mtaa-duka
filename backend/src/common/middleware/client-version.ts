import { HEADERS } from '@mtaani/constants';
import { compareVersions, parseClientHeader, type ClientInfo } from '@mtaani/shared-utils';
import type { RequestHandler } from 'express';
import type { Queryable } from '../../database/db';
import { AppError } from '../errors';

/** Minimum app versions the API still serves, from `config_values` key `clients.min_supported` (maker-checker). */
export type MinSupported = Partial<Record<ClientInfo['app'], string>>;
export const MIN_SUPPORTED_KEY = 'clients.min_supported';

declare module 'express-serve-static-core' {
  interface Request {
    client?: ClientInfo;
  }
}

/** Reads the published value, cached briefly so the gate costs one query a minute, not one per request. */
export function minSupportedReader(db: Queryable, ttlMs = 60_000) {
  let cached: { at: number; value: MinSupported } | null = null;
  return async (): Promise<MinSupported> => {
    if (cached && Date.now() - cached.at < ttlMs) return cached.value;
    const res = await db.query(
      `select value from public.config_values where key = $1 and scope_type = 'global' and status = 'published'`,
      [MIN_SUPPORTED_KEY],
    );
    cached = { at: Date.now(), value: (res.rows[0]?.value as MinSupported | undefined) ?? {} };
    return cached.value;
  };
}

/**
 * Mobile version gate. Apps send `X-Client: customer/1.2.0 (34) android`. Below the published minimum the API answers
 * 426 UPGRADE_REQUIRED. **Off until `clients.min_supported` is published** — and it must not be published before the
 * "Update required" screens (CP-17, SP-10, RP-12) are designed and built (D-19). Requests without the header
 * (admin server, tools) pass: the gate protects old app builds, it is not an access control.
 */
export function clientVersionGate(read: () => Promise<MinSupported>): RequestHandler {
  return (req, _res, next) => {
    const client = parseClientHeader(req.header(HEADERS.client));
    if (!client) return next();
    req.client = client;
    read()
      .then((min) => {
        const floor = min[client.app];
        if (floor && compareVersions(client.version, floor) < 0)
          return next(new AppError('UPGRADE_REQUIRED', undefined, { app: client.app, minimum: floor }));
        next();
      })
      .catch(next);
  };
}
