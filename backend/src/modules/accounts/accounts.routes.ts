import { DeletionRequestBody } from '@mtaani/validation';
import { CLIENT_APPS, type ClientApp } from '@mtaani/types';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { AppDeps } from '../../config/deps';
import { rateLimit } from '../../common/security/rate-limit';
import { requirePermission } from '../../common/security/rbac';
import { maskUserId } from './mask';
import * as svc from './accounts.service';
import { exportPersonalData } from './export.service';
import { listPrivacyRequests } from './deletion.repository';

const AppQuery = z.object({ app: z.enum(CLIENT_APPS) });

/** /v1/me/deletion and /v1/me/export — the signed-in person's own account (CP-13 and shop/rider equivalents). */
export function accountRoutes(deps: AppDeps): Router {
  const r = Router();
  const sensitive = rateLimit({ name: 'account-privacy', points: 10, durationSec: 3600, redis: deps.redis, key: 'user' });
  r.get('/deletion', (async (req, res) => { res.json(await svc.deletionStatus(deps, req.auth!)); }) as RequestHandler);
  r.post('/deletion', sensitive, (async (req, res) => {
    res.status(201).json(await svc.requestDeletion(deps, req.auth!, DeletionRequestBody.parse(req.body), req.ip ?? null, req.id));
  }) as RequestHandler);
  r.delete('/deletion', sensitive, (async (req, res) => { res.json(await svc.cancelDeletion(deps, req.auth!, req.ip ?? null, req.id)); }) as RequestHandler);
  r.get('/export', sensitive, (async (req, res) => {
    const { app } = AppQuery.parse(req.query);
    const body = await exportPersonalData(deps, req.auth!, app as ClientApp, req.ip ?? null, req.id);
    const day = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="mtaani-my-data-${day}.json"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(body);
  }) as RequestHandler);
  return r;
}

/** /v1/admin/privacy-requests — AP-9: deletion and export requests (no personal data; user ids masked). */
export function privacyRequestsAdminRoutes(deps: AppDeps): Router {
  const r = Router();
  r.use(requirePermission('privacy_requests.view'));
  r.get('/', (async (_req, res) => {
    const rows = await listPrivacyRequests(deps.db, 200);
    res.json({
      items: rows.map((x) => ({
        ...x, userId: maskUserId(x.userId), requestedAt: new Date(x.requestedAt).toISOString(),
        scheduledFor: x.scheduledFor ? new Date(x.scheduledFor).toISOString() : null, completedAt: x.completedAt ? new Date(x.completedAt).toISOString() : null,
      })),
    });
  }) as RequestHandler);
  return r;
}
