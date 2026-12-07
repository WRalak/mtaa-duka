import { areaKm2, bboxOf, boundariesOverlap, boundaryProblems, pointInBoundary, type Boundary } from '@mtaani/utils';
import type { AuthContext } from '../../common/security/auth-context';
import { AppError } from '../../common/errors';
import type { AppDeps } from '../../config/deps';
import { withTx, type Db, type Queryable } from '../../database/db';
import { requestApproval } from '../administration/approvals.service';
import { recordAudit } from '../audit-logs/audit.repository';
import * as repo from './service-areas.repository';

/**
 * Service areas (B-1, A-8). Nairobi is the pilot city; each neighbourhood is its own area with a polygon boundary
 * drawn by Operations. Nothing here hardcodes a boundary, fee or hours. A draft or inactive area is edited directly;
 * an ACTIVE area changes only through a second person's approval, and activation always needs one (D-6). An area
 * can't go live without a boundary, a delivery fee and ordering hours, and never overlapping another live area.
 */

type Settings = Partial<{
  name: string; boundary: Boundary | null; boundaryNote: string | null; deliveryFeeKsh: number | null; extraShopFeeKsh: number | null;
  distanceChargePerKmKsh: number | null; distanceChargeFromKm: number | null; maxShopsPerOrder: number | null; shopRequestRadiusM: number | null;
  orderingOpens: string | null; orderingCloses: string | null; acceptingOrders: boolean;
}>;

const APPROVAL_DUE_SECONDS = 4 * 3600;

function geometryOf(boundary: Boundary | null): repo.GeometryColumns {
  if (!boundary) return { boundary: null, bbox: null, areaKm2: null };
  const problems = boundaryProblems(boundary);
  if (problems.length) throw new AppError('VALIDATION_FAILED', 'The boundary is not a valid area. Redraw it and try again.', { field: 'boundary', problems });
  return { boundary, bbox: bboxOf(boundary), areaKm2: Math.round(areaKm2(boundary) * 1000) / 1000 };
}

/** What must be true before an area can take orders. Returns the missing items in plain words. */
export function activationGaps(a: Pick<repo.ServiceAreaRow, 'boundary' | 'deliveryFeeKsh' | 'orderingOpens' | 'orderingCloses'>): string[] {
  const gaps: string[] = [];
  if (!a.boundary) gaps.push('boundary');
  if (a.deliveryFeeKsh === null) gaps.push('delivery fee');
  if (!a.orderingOpens || !a.orderingCloses) gaps.push('ordering hours');
  return gaps;
}

async function assertNoOverlap(q: Queryable, areaId: string, boundary: Boundary) {
  const clash = (await repo.activeAreas(q, areaId)).find((o) => o.boundary && boundariesOverlap(boundary, o.boundary));
  if (clash) throw new AppError('CONFLICT', `This boundary overlaps ${clash.name}, which is live. Adjust one of them first.`, { overlapsAreaId: clash.id });
}

export async function listForAdmin(db: Db) {
  const [cities, areas, pending] = await Promise.all([repo.listCities(db), repo.listAreas(db), repo.pendingApprovalRefs(db)]);
  return { cities, items: areas.map((a) => toView(a, pending.get(a.id) ?? null)) };
}

export async function getForAdmin(db: Db, id: string) {
  const a = await repo.findArea(db, id);
  if (!a) throw new AppError('NOT_FOUND');
  return toView(a, (await repo.pendingApprovalRefs(db)).get(id) ?? null);
}

function toView(a: repo.ServiceAreaRow, pendingApprovalRef: string | null) {
  const { cityTimezone: _tz, ...rest } = a;
  return { ...rest, pendingApprovalRef, updatedAt: new Date(a.updatedAt).toISOString(), activatedAt: a.activatedAt ? new Date(a.activatedAt).toISOString() : null };
}

export async function createArea(deps: AppDeps, actor: AuthContext, body: Settings & { cityId: string; name: string }, requestId: string) {
  const geometry = geometryOf(body.boundary ?? null);
  return withTx(deps.db, async (tx) => {
    if (!(await repo.cityExists(tx, body.cityId))) throw new AppError('NOT_FOUND', 'That city does not exist.');
    const id = await repo.insertArea(tx, body.cityId, body, geometry, actor.userId).catch(uniqueName);
    await recordAudit(tx, {
      actorId: actor.userId, actorKind: 'staff', actorRole: actor.staffRole, action: 'service_area.created', actionGroup: 'platform_settings',
      accountType: 'service_area', accountId: id, after: { ...body, boundary: body.boundary ? `${geometry.areaKm2} km²` : null }, requestId,
    });
    return (await repo.findArea(tx, id))!;
  });
}

function uniqueName(err: unknown): never {
  if ((err as { code?: string }).code === '23505') throw new AppError('CONFLICT', 'An area with this name already exists in this city.');
  throw err;
}

/**
 * Draft/inactive areas: applied now. Active areas: a change request for a second person (service_area.change);
 * nothing changes until it is approved.
 */
export async function updateArea(deps: AppDeps, actor: AuthContext, id: string, body: Settings & { reason?: string }, requestId: string) {
  const { reason, ...changes } = body;
  const geometry = 'boundary' in changes ? geometryOf(changes.boundary ?? null) : undefined;
  const current = await repo.findArea(deps.db, id);
  if (!current) throw new AppError('NOT_FOUND');
  if (current.status === 'active') {
    if (geometry && !geometry.boundary) throw new AppError('VALIDATION_FAILED', 'A live area must keep a boundary. Deactivate it first.', { field: 'boundary' });
    const after = { ...current, ...changes };
    const gaps = activationGaps(after);
    if (gaps.length) throw new AppError('VALIDATION_FAILED', `A live area needs a ${gaps.join(', ')}.`, { missing: gaps });
    if (!reason) throw new AppError('VALIDATION_FAILED', 'Say why this live area should change.', { field: 'reason' });
    await assertNoPending(deps.db, id);
    const approval = await requestApproval(deps.db, {
      action: 'service_area.change', payload: { areaId: id, areaName: current.name, version: current.version, changes },
      reason, requestedBy: actor.userId, requesterRole: actor.staffRole, dueInSeconds: APPROVAL_DUE_SECONDS, requestId,
    });
    return { status: 'approval_required' as const, approvalRef: approval.ref };
  }
  await withTx(deps.db, async (tx) => {
    await repo.updateArea(tx, id, changes, geometry, actor.userId).catch(uniqueName);
    await recordAudit(tx, {
      actorId: actor.userId, actorKind: 'staff', actorRole: actor.staffRole, action: 'service_area.updated', actionGroup: 'platform_settings',
      accountType: 'service_area', accountId: id, before: summary(current), after: summary({ ...current, ...changes, areaKm2: geometry?.areaKm2 ?? current.areaKm2 }), requestId,
    });
  });
  return { status: 'updated' as const, area: await getForAdmin(deps.db, id) };
}

async function assertNoPending(db: Db, id: string) {
  const ref = (await repo.pendingApprovalRefs(db)).get(id);
  if (ref) throw new AppError('CONFLICT', `${ref} is already waiting for a decision on this area.`, { approvalRef: ref });
}

/** Audit-friendly snapshot: settings, and the boundary as its size (the full polygon stays in the table). */
function summary(a: Partial<repo.ServiceAreaRow>) {
  const { boundary, cityId: _c, cityName: _n, cityTimezone: _t, updatedAt: _u, ...rest } = a;
  return { ...rest, boundary: boundary ? `${a.areaKm2 ?? '?'} km²` : null };
}

export async function requestActivation(deps: AppDeps, actor: AuthContext, id: string, reason: string, requestId: string) {
  const a = await repo.findArea(deps.db, id);
  if (!a) throw new AppError('NOT_FOUND');
  if (a.status === 'active') throw new AppError('CONFLICT', 'This area is already live.');
  const gaps = activationGaps(a);
  if (gaps.length) throw new AppError('VALIDATION_FAILED', `Add a ${gaps.join(', ')} before asking to go live.`, { missing: gaps });
  await assertNoOverlap(deps.db, id, a.boundary!);
  await assertNoPending(deps.db, id);
  const approval = await requestApproval(deps.db, {
    action: 'service_area.activate', payload: { areaId: id, areaName: a.name, cityName: a.cityName, version: a.version, areaKm2: a.areaKm2 },
    reason, requestedBy: actor.userId, requesterRole: actor.staffRole, dueInSeconds: APPROVAL_DUE_SECONDS, requestId,
  });
  return { status: 'approval_required' as const, approvalRef: approval.ref };
}

/** Taking an area offline is a safety action: immediate, audited, no second person needed. */
export async function deactivate(deps: AppDeps, actor: AuthContext, id: string, reason: string, requestId: string) {
  return withTx(deps.db, async (tx) => {
    const a = await repo.findArea(tx, id, { forUpdate: true });
    if (!a) throw new AppError('NOT_FOUND');
    if (a.status !== 'active') throw new AppError('CONFLICT', 'This area is not live.');
    await repo.setStatus(tx, id, 'inactive', actor.userId, null);
    await recordAudit(tx, {
      actorId: actor.userId, actorKind: 'staff', actorRole: actor.staffRole, action: 'service_area.deactivated', actionGroup: 'platform_settings',
      accountType: 'service_area', accountId: id, before: { status: 'active' }, after: { status: 'inactive', reason }, requestId,
    });
    return { status: 'inactive' as const };
  });
}

// ---------- approval executors (run inside the approval transaction) ----------

async function lockSameVersion(tx: Queryable, payload: Record<string, unknown>) {
  const a = await repo.findArea(tx, String(payload.areaId), { forUpdate: true });
  if (!a) throw new AppError('NOT_FOUND', 'This area no longer exists.');
  if (a.version !== Number(payload.version))
    throw new AppError('CONFLICT', 'The area was edited after this request was made. Reject it and ask for a new one.');
  return a;
}

export async function executeActivation(tx: Queryable, payload: Record<string, unknown>, decidedBy: string, ref: string) {
  const a = await lockSameVersion(tx, payload);
  if (a.status === 'active') throw new AppError('CONFLICT', 'This area is already live.');
  const gaps = activationGaps(a);
  if (gaps.length) throw new AppError('CONFLICT', `The area is missing a ${gaps.join(', ')}.`);
  await assertNoOverlap(tx, a.id, a.boundary!);
  await repo.setStatus(tx, a.id, 'active', decidedBy, ref);
  await recordAudit(tx, {
    actorId: decidedBy, actorKind: 'staff', action: 'service_area.activated', actionGroup: 'platform_settings',
    accountType: 'service_area', accountId: a.id, before: { status: a.status }, after: { status: 'active' }, approvalRef: ref,
  });
}

export async function executeChange(tx: Queryable, payload: Record<string, unknown>, decidedBy: string, ref: string) {
  const a = await lockSameVersion(tx, payload);
  const changes = payload.changes as Settings;
  const geometry = 'boundary' in changes ? geometryOf(changes.boundary ?? null) : undefined;
  if (a.status === 'active' && geometry?.boundary) await assertNoOverlap(tx, a.id, geometry.boundary);
  await repo.updateArea(tx, a.id, changes, geometry, decidedBy);
  await recordAudit(tx, {
    actorId: decidedBy, actorKind: 'staff', action: 'service_area.changed', actionGroup: 'platform_settings',
    accountType: 'service_area', accountId: a.id, before: summary(a), after: summary({ ...a, ...changes, areaKm2: geometry?.areaKm2 ?? a.areaKm2 }), approvalRef: ref,
  });
}

// ---------- customers: coverage check and waitlist (C06) ----------

/** Current wall-clock time "HH:MM" in a time zone. */
export function clockIn(timeZone: string, now: Date): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}

/** Whether ordering is open at `hhmm`; windows that pass midnight (e.g. 18:00–02:00) are supported. */
export function withinHours(opens: string, closes: string, hhmm: string): boolean {
  return opens <= closes ? hhmm >= opens && hhmm < closes : hhmm >= opens || hhmm < closes;
}

export async function coverage(deps: AppDeps, auth: AuthContext, lat: number, lng: number, now = new Date()) {
  const candidates = await repo.activeAreasNear(deps.db, lat, lng);
  const hit = candidates.find((a) => a.boundary && pointInBoundary(a.boundary, { lat, lng }));
  const waiting = await repo.onWaitlist(deps.db, auth.userId);
  if (!hit) {
    const liveAreaNames = (await repo.activeAreas(deps.db)).filter((a) => a.acceptingOrders).map((a) => a.name);
    return { served: false, area: null, city: null, liveAreaNames, onWaitlist: waiting };
  }
  const openNow = hit.orderingOpens && hit.orderingCloses ? withinHours(hit.orderingOpens, hit.orderingCloses, clockIn(hit.cityTimezone, now)) : null;
  return {
    served: true,
    area: {
      id: hit.id, name: hit.name, acceptingOrders: hit.acceptingOrders, openNow, orderingOpens: hit.orderingOpens, orderingCloses: hit.orderingCloses,
      deliveryFeeKsh: hit.deliveryFeeKsh, extraShopFeeKsh: hit.extraShopFeeKsh,
    },
    city: { name: hit.cityName },
    liveAreaNames: [],
    onWaitlist: waiting,
  };
}

export async function setWaitlist(deps: AppDeps, auth: AuthContext, body: { lat: number; lng: number; join: boolean }) {
  if (body.join) await repo.joinWaitlist(deps.db, auth.userId, body.lat, body.lng);
  else await repo.leaveWaitlist(deps.db, auth.userId);
  return { onWaitlist: body.join };
}

/**
 * Tells waitlisted customers by SMS when an active area now covers their point (C06 promise). Runs on the API's
 * scheduler (the worker holds no SMS credentials). Respects the SMS-updates setting; one message per person.
 */
export async function notifyWaitlist(deps: AppDeps, batch = 100): Promise<{ notified: number }> {
  let notified = 0;
  await withTx(deps.db, async (tx) => {
    const rows = await repo.waitlistToNotify(tx, batch);
    if (!rows.length) return;
    const areas = (await repo.activeAreas(tx)).filter((a) => a.boundary && a.acceptingOrders);
    for (const w of rows) {
      const area = areas.find((a) => pointInBoundary(a.boundary!, { lat: w.lat, lng: w.lng }));
      if (!area) continue;
      if (w.phone && w.smsUpdates) {
        try {
          await deps.sms.send(w.phone, `Mtaani now delivers in ${area.name}. Open the app to order from shops near you.`);
        } catch (err) {
          deps.logger.warn({ err: (err as Error).message }, 'waitlist SMS failed; will retry');
          continue;
        }
      }
      await repo.markNotified(tx, w.userId, area.id);
      notified++;
    }
  });
  return { notified };
}
