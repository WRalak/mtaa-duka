import { HEADERS } from '@mtaani/constants';
import { parseClientHeader, type ClientInfo } from '@mtaani/utils';
import type { RequestHandler } from 'express';
import { releaseStatus, type ReleasePolicyRow } from '../../modules/releases/releases.service';
import { AppError } from '../errors';

declare module 'express-serve-static-core' {
  interface Request {
    client?: ClientInfo;
  }
}

/**
 * Mobile version gate (H-8). Apps send `X-Client: customer/1.2.0 (34) android`. Below the minimum supported version
 * in `app_release_policies` for that app and platform, the API answers 426 UPGRADE_REQUIRED and the app shows its
 * update-required screen (CP-17, SP-10, RP-12). Each app and platform is configured on its own; no row = no gate.
 * Requests without the header (admin server, tools) and public routes pass: the gate protects old app builds, it is
 * not an access control.
 */
export function clientVersionGate(read: () => Promise<Map<string, ReleasePolicyRow>>): RequestHandler {
  return (req, _res, next) => {
    const client = parseClientHeader(req.header(HEADERS.client));
    if (!client) return next();
    req.client = client;
    if (!client.platform || req.path.startsWith('/public/')) return next();
    const platform = client.platform;
    read()
      .then((policies) => {
        const s = releaseStatus(policies.get(`${client.app}/${platform}`), client.app, platform, client.version);
        if (s.updateRequired)
          return next(new AppError('UPGRADE_REQUIRED', s.message ?? undefined, {
            app: client.app, platform, minimum: s.minimumSupportedVersion, storeUrl: s.storeUrl,
          }));
        next();
      })
      .catch(next);
  };
}
