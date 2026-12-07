import { CoverageQuery, ServiceAreaActionBody, ServiceAreaCreateBody, ServiceAreaUpdateBody, WaitlistBody } from '@mtaani/validation';
import { Router, type RequestHandler } from 'express';
import type { AppDeps } from '../../config/deps';
import { idempotent } from '../../common/middleware/idempotency';
import { requirePermission } from '../../common/security/rbac';
import { AppError } from '../../common/errors';
import * as svc from './service-areas.service';

/** /v1/admin/service-areas — Operations manage areas (A13, AP-8). */
export function serviceAreasAdminRoutes(deps: AppDeps): Router {
  const r = Router();
  r.use(requirePermission('service_areas.manage'));
  r.get('/', (async (_req, res) => { res.json(await svc.listForAdmin(deps.db)); }) as RequestHandler);
  r.get('/:id', (async (req, res) => { res.json(await svc.getForAdmin(deps.db, String(req.params.id))); }) as RequestHandler);
  r.post('/', idempotent(deps.db), (async (req, res) => {
    const area = await svc.createArea(deps, req.auth!, ServiceAreaCreateBody.parse(req.body), req.id);
    res.status(201).json(await svc.getForAdmin(deps.db, area.id));
  }) as RequestHandler);
  r.patch('/:id', idempotent(deps.db), (async (req, res) => {
    const out = await svc.updateArea(deps, req.auth!, String(req.params.id), ServiceAreaUpdateBody.parse(req.body), req.id);
    if (out.status === 'approval_required') res.status(202).json({ approvalRef: out.approvalRef, status: 'pending' });
    else res.json(out.area);
  }) as RequestHandler);
  r.post('/:id/activation-requests', idempotent(deps.db), (async (req, res) => {
    const out = await svc.requestActivation(deps, req.auth!, String(req.params.id), ServiceAreaActionBody.parse(req.body).reason, req.id);
    res.status(202).json({ approvalRef: out.approvalRef, status: 'pending' });
  }) as RequestHandler);
  r.post('/:id/deactivate', idempotent(deps.db), (async (req, res) => {
    await svc.deactivate(deps, req.auth!, String(req.params.id), ServiceAreaActionBody.parse(req.body).reason, req.id);
    res.json(await svc.getForAdmin(deps.db, String(req.params.id)));
  }) as RequestHandler);
  return r;
}

/** /v1/coverage — customers check a delivery point (C05 → C06). */
export function coverageRoutes(deps: AppDeps): Router {
  const r = Router();
  r.use((req, _res, next) => (req.auth?.appRoles.includes('customer') ? next() : next(new AppError('FORBIDDEN'))));
  r.get('/', (async (req, res) => {
    const q = CoverageQuery.parse(req.query);
    res.json(await svc.coverage(deps, req.auth!, q.lat, q.lng));
  }) as RequestHandler);
  r.put('/waitlist', (async (req, res) => { res.json(await svc.setWaitlist(deps, req.auth!, WaitlistBody.parse(req.body))); }) as RequestHandler);
  return r;
}
