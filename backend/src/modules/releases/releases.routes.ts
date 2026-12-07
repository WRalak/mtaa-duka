import { ReleasePolicyBody, ReleaseQuery } from '@mtaani/validation';
import { CLIENT_APPS, MOBILE_PLATFORMS } from '@mtaani/types';
import { Router, type RequestHandler } from 'express';
import type { AppDeps } from '../../config/deps';
import { idempotent } from '../../common/middleware/idempotency';
import { requirePermission } from '../../common/security/rbac';
import { listPolicies, pendingByKey, policyReader, releaseStatus, requestPolicyChange } from './releases.service';

/** /v1/public/app-release — no sign-in needed: an app checks before anything else, even when signed out. */
export function publicReleaseRoutes(deps: AppDeps): Router {
  const read = policyReader(deps.db);
  const r = Router();
  r.get('/', (async (req, res) => {
    const q = ReleaseQuery.parse(req.query);
    const policies = await read();
    res.setHeader('Cache-Control', 'no-store');
    res.json(releaseStatus(policies.get(`${q.app}/${q.platform}`), q.app, q.platform, q.version));
  }) as RequestHandler);
  return r;
}

/** /v1/admin/app-releases — every app × platform, configured or not, with any pending change. */
export function releasesAdminRoutes(deps: AppDeps): Router {
  const r = Router();
  r.use(requirePermission('app_releases.manage'));
  r.get('/', (async (_req, res) => {
    const [rows, pending] = await Promise.all([listPolicies(deps.db), pendingByKey(deps.db)]);
    const byKey = new Map(rows.map((x) => [`${x.app}/${x.platform}`, x]));
    const items = CLIENT_APPS.flatMap((app) => MOBILE_PLATFORMS.map((platform) => {
      const p = byKey.get(`${app}/${platform}`);
      return {
        app, platform, minSupportedVersion: p?.minSupportedVersion ?? null, latestVersion: p?.latestVersion ?? null, storeUrl: p?.storeUrl ?? null,
        message: p?.message ?? null, updatedAt: p?.updatedAt ? new Date(p.updatedAt).toISOString() : null, approvalRef: p?.approvalRef ?? null,
        pendingApprovalRef: pending.get(`${app}/${platform}`) ?? null,
      };
    }));
    res.json({ items });
  }) as RequestHandler);
  r.post('/change-requests', idempotent(deps.db), (async (req, res) => {
    res.status(202).json(await requestPolicyChange(deps.db, req.auth!, ReleasePolicyBody.parse(req.body), req.id));
  }) as RequestHandler);
  return r;
}
