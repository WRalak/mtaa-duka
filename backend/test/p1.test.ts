import { randomUUID } from 'node:crypto';
import { createAuthUser } from '@mtaani/supabase-client/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import type { AppDeps } from '../src/config/deps';
import { processDueDeletions } from '../src/modules/accounts/accounts.service';
import { notifyWaitlist, withinHours } from '../src/modules/service-areas/service-areas.service';
import { captureLogger, FakeAuthAdmin, FakeSms, setup, staffUser, testEnv, token } from './helpers';

// Test shapes only: small abstract squares placed near Nairobi so lat/lng are realistic. They are NOT the pilot
// boundary (pending the owner's approval, A-8) and are never seeded anywhere.
const square = (lng: number, lat: number, s = 0.01) => ({
  type: 'Polygon' as const,
  coordinates: [[[lng, lat], [lng + s, lat], [lng + s, lat + s], [lng, lat + s], [lng, lat]]],
});

let ctx: Awaited<ReturnType<typeof setup>>;
let deps: AppDeps;
let nairobi: string;
const bearer = (t: string) => ({ authorization: `Bearer ${t}` });
let n = 0;
const key = () => `p1-key-${++n}-${randomUUID().slice(0, 8)}`;

beforeAll(async () => {
  ctx = await setup();
  deps = { env: testEnv(), db: ctx.db, logger: captureLogger().logger, sms: ctx.sms, authAdmin: ctx.authAdmin };
  nairobi = (await ctx.db.query(`select id from public.cities where name = 'Nairobi'`)).rows[0].id;
});
afterAll(async () => ctx?.db.end());

async function customer(phone = '254712345678', smsUpdates = true) {
  const id = randomUUID();
  await createAuthUser(ctx.db, id);
  await ctx.db.query(`insert into public.profiles (id, phone_e164, full_name, sms_updates) values ($1, $2, 'Test Person', $3)`, [id, `+${phone}`, smsUpdates]);
  await ctx.db.query(`insert into public.user_roles (user_id, role) values ($1, 'customer')`, [id]);
  await ctx.db.query(`insert into public.consents (user_id, kind, version, granted) values ($1, 'terms', 'v1', true)`, [id]);
  return { id, t: await token({ sub: id, roles: ['customer'], phone }) };
}

async function approve(ref: string, checkerToken: string) {
  return request(ctx.app).post(`/v1/admin/approvals/${ref}/approve`).set(bearer(checkerToken)).set('idempotency-key', key()).send({ note: 'Checked the map and fees' });
}

describe('Nairobi is the pilot city; no area is active by default (B-1, A-8)', () => {
  it('seeds the city but no service area or boundary', async () => {
    expect((await ctx.db.query(`select status from public.cities where name = 'Nairobi'`)).rows[0].status).toBe('pilot');
    expect((await ctx.db.query('select count(*)::int c from public.service_areas')).rows[0].c).toBe(0);
    const c = await customer();
    const res = await request(ctx.app).get('/v1/coverage?lat=-1.28&lng=36.78').set(bearer(c.t));
    expect(res.body).toEqual({ served: false, area: null, city: null, liveAreaNames: [], onWaitlist: false });
  });
});

describe('service areas (admin)', () => {
  let ops1: Awaited<ReturnType<typeof staffUser>>, ops2: Awaited<ReturnType<typeof staffUser>>, fin: Awaited<ReturnType<typeof staffUser>>;
  beforeAll(async () => {
    ops1 = await staffUser(ctx.db, 'ops_manager');
    ops2 = await staffUser(ctx.db, 'ops_manager');
    fin = await staffUser(ctx.db, 'finance_manager');
  });

  it('only Operations and Super admins manage areas', async () => {
    const support = await staffUser(ctx.db, 'customer_support');
    await request(ctx.app).get('/v1/admin/service-areas').set(bearer(support.token)).expect(403);
    const res = await request(ctx.app).get('/v1/admin/service-areas').set(bearer(ops1.token)).expect(200);
    expect(res.body.cities.map((c: { name: string }) => c.name)).toContain('Nairobi');
  });

  it('rejects invalid boundaries with the reason', async () => {
    const bowtie = { type: 'Polygon', coordinates: [[[36.7, -1.3], [36.71, -1.29], [36.71, -1.3], [36.7, -1.29], [36.7, -1.3]]] };
    const res = await request(ctx.app).post('/v1/admin/service-areas').set(bearer(ops1.token)).set('idempotency-key', key())
      .send({ cityId: nairobi, name: 'Bad shape', boundary: bowtie });
    expect(res.status).toBe(400);
    expect(res.body.error.details.problems).toContain('self_intersecting');
  });

  let areaId: string;
  it('creates a draft without inventing settings, and refuses to go live until boundary, fee and hours exist', async () => {
    const created = await request(ctx.app).post('/v1/admin/service-areas').set(bearer(ops1.token)).set('idempotency-key', key())
      .send({ cityId: nairobi, name: 'Test area A', boundary: square(36.70, -1.30) });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ status: 'draft', deliveryFeeKsh: null, orderingOpens: null, cityName: 'Nairobi', label: 'pilot' });
    expect(created.body.areaKm2).toBeGreaterThan(1);
    areaId = created.body.id;
    const early = await request(ctx.app).post(`/v1/admin/service-areas/${areaId}/activation-requests`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ reason: 'Pilot launch' });
    expect(early.status).toBe(400);
    expect(early.body.error.details.missing).toEqual(['delivery fee', 'ordering hours']);
    const edited = await request(ctx.app).patch(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token)).set('idempotency-key', key())
      .send({ deliveryFeeKsh: 1, orderingOpens: '06:30', orderingCloses: '21:30' });
    expect(edited.status).toBe(200);
    expect(edited.body.version).toBe(2);
  });

  it('activation needs a second person; the requester cannot approve it', async () => {
    const req = await request(ctx.app).post(`/v1/admin/service-areas/${areaId}/activation-requests`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ reason: 'Pilot launch' });
    expect(req.status).toBe(202);
    const dup = await request(ctx.app).post(`/v1/admin/service-areas/${areaId}/activation-requests`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ reason: 'again' });
    expect(dup.status).toBe(409);
    expect((await approve(req.body.approvalRef, ops1.token)).status).toBe(403);
    expect((await request(ctx.app).get(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token))).body.status).toBe('draft');
    expect((await approve(req.body.approvalRef, ops2.token)).status).toBe(200);
    const area = await request(ctx.app).get(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token));
    expect(area.body).toMatchObject({ status: 'active', activationApprovalRef: req.body.approvalRef, pendingApprovalRef: null });
  });

  it('customers inside are served; outside see C06; non-customers cannot probe', async () => {
    const c = await customer('254711000001');
    const inside = await request(ctx.app).get('/v1/coverage?lat=-1.295&lng=36.705').set(bearer(c.t));
    expect(inside.body).toMatchObject({ served: true, area: { id: areaId, name: 'Test area A', deliveryFeeKsh: 1, acceptingOrders: true }, city: { name: 'Nairobi' } });
    const outside = await request(ctx.app).get('/v1/coverage?lat=-1.25&lng=36.80').set(bearer(c.t));
    expect(outside.body).toMatchObject({ served: false, liveAreaNames: ['Test area A'] });
    const rider = await token({ roles: ['rider'] });
    await request(ctx.app).get('/v1/coverage?lat=-1.295&lng=36.705').set(bearer(rider)).expect(403);
  });

  it('refuses to activate an area overlapping a live one', async () => {
    const b = await request(ctx.app).post('/v1/admin/service-areas').set(bearer(ops1.token)).set('idempotency-key', key())
      .send({ cityId: nairobi, name: 'Test area B', boundary: square(36.705, -1.295), deliveryFeeKsh: 1, orderingOpens: '06:30', orderingCloses: '21:30' });
    const res = await request(ctx.app).post(`/v1/admin/service-areas/${b.body.id}/activation-requests`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ reason: 'Expand' });
    expect(res.status).toBe(409);
    expect(res.body.error.details.overlapsAreaId).toBe(areaId);
  });

  it('a live area changes only through approval by Finance, and a stale request cannot be applied', async () => {
    const change = await request(ctx.app).patch(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token)).set('idempotency-key', key())
      .send({ deliveryFeeKsh: 2, reason: 'Fee review' });
    expect(change.status).toBe(202);
    expect((await request(ctx.app).get(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token))).body.deliveryFeeKsh).toBe(1);
    expect((await approve(change.body.approvalRef, ops2.token)).status).toBe(403); // ops can't approve a live-area change
    expect((await approve(change.body.approvalRef, fin.token)).status).toBe(200);
    expect((await request(ctx.app).get(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token))).body.deliveryFeeKsh).toBe(2);
    const noReason = await request(ctx.app).patch(`/v1/admin/service-areas/${areaId}`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ deliveryFeeKsh: 3 });
    expect(noReason.status).toBe(400);
  });

  it('deactivates at once (safety), and customers are no longer served', async () => {
    const res = await request(ctx.app).post(`/v1/admin/service-areas/${areaId}/deactivate`).set(bearer(ops1.token)).set('idempotency-key', key()).send({ reason: 'Flooding' });
    expect(res.body.status).toBe('inactive');
    const c = await customer('254711000002');
    expect((await request(ctx.app).get('/v1/coverage?lat=-1.295&lng=36.705').set(bearer(c.t))).body.served).toBe(false);
    const audit = await ctx.db.query(`select action from public.audit_log where account_id = $1 order by id`, [areaId]);
    expect(audit.rows.map((r) => r.action)).toEqual(['service_area.created', 'service_area.updated', 'service_area.activated', 'service_area.changed', 'service_area.deactivated']);
  });
});

describe('waitlist SMS (C06 promise)', () => {
  it('tells waiting customers once, when a live area covers them, respecting SMS settings', async () => {
    const yes = await customer('254722000001', true);
    const no = await customer('254722000002', false);
    for (const u of [yes, no])
      await request(ctx.app).put('/v1/coverage/waitlist').set(bearer(u.t)).send({ lat: -1.1055, lng: 36.6055, join: true }).expect(200);
    const sms = new FakeSms();
    expect(await notifyWaitlist({ ...deps, sms })).toEqual({ notified: 0 }); // nothing live there yet
    const sa = await staffUser(ctx.db, 'super_admin');
    const ops = await staffUser(ctx.db, 'ops_manager');
    const area = await request(ctx.app).post('/v1/admin/service-areas').set(bearer(ops.token)).set('idempotency-key', key())
      .send({ cityId: nairobi, name: 'Test area C', boundary: square(36.60, -1.11), deliveryFeeKsh: 1, orderingOpens: '07:00', orderingCloses: '20:00' });
    const r = await request(ctx.app).post(`/v1/admin/service-areas/${area.body.id}/activation-requests`).set(bearer(ops.token)).set('idempotency-key', key()).send({ reason: 'Open C' });
    expect((await approve(r.body.approvalRef, sa.token)).status).toBe(200);
    expect(await notifyWaitlist({ ...deps, sms })).toEqual({ notified: 2 });
    expect(sms.sent).toEqual([{ to: '+254722000001', message: 'Mtaani now delivers in Test area C. Open the app to order from shops near you.' }]);
    expect(await notifyWaitlist({ ...deps, sms })).toEqual({ notified: 0 });
  });

  it('handles ordering hours across midnight', () => {
    expect(withinHours('06:30', '21:30', '06:29')).toBe(false);
    expect(withinHours('06:30', '21:30', '12:00')).toBe(true);
    expect(withinHours('18:00', '02:00', '01:00')).toBe(true);
    expect(withinHours('18:00', '02:00', '03:00')).toBe(false);
  });
});

describe('account deletion (B-14)', () => {
  beforeEach(() => { ctx.sms.sent = []; ctx.authAdmin.deleted = []; ctx.authAdmin.failDelete = false; });

  it('needs typed confirmation, waits 30 days, and can be cancelled', async () => {
    const c = await customer('254733000001');
    await request(ctx.app).post('/v1/me/deletion').set(bearer(c.t)).send({ app: 'customer', confirm: 'yes' }).expect(400);
    const res = await request(ctx.app).post('/v1/me/deletion').set(bearer(c.t)).send({ app: 'customer', confirm: 'DELETE', reason: 'Moving away' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: 'scheduled', graceDays: 30 });
    const days = (Date.parse(res.body.scheduledFor) - Date.parse(res.body.requestedAt)) / 86_400_000;
    expect(days).toBeCloseTo(30, 3);
    expect(res.body.retained.map((r: { period: string }) => r.period)).toEqual(Array(5).fill('Period set by law — awaiting legal confirmation'));
    expect(ctx.sms.sent[0]?.message).toMatch(/will be deleted on \d+ \w+ \d{4}/);
    expect((await request(ctx.app).post('/v1/me/deletion').set(bearer(c.t)).send({ app: 'customer', confirm: 'DELETE' })).body.error.code).toBe('DELETION_SCHEDULED');
    const cancelled = await request(ctx.app).delete('/v1/me/deletion').set(bearer(c.t)).expect(200);
    expect(cancelled.body.status).toBe('none');
    expect((await request(ctx.app).delete('/v1/me/deletion').set(bearer(c.t))).body.error.code).toBe('NO_DELETION_SCHEDULED');
    // Cancelled before the date: nothing is erased.
    expect(await processDueDeletions(deps, new Date(Date.now() + 40 * 86_400_000))).toEqual({ completed: 0, failed: 0 });
    expect((await ctx.db.query('select status from public.profiles where id = $1', [c.id])).rows[0].status).toBe('active');
  });

  it('staff accounts are not deleted from the app', async () => {
    const s = await staffUser(ctx.db, 'ops_manager');
    expect((await request(ctx.app).post('/v1/me/deletion').set(bearer(s.token)).send({ app: 'customer', confirm: 'DELETE' })).body.error.code).toBe('STAFF_ACCOUNT');
  });

  it('after the grace period erases personal data, closes sign-in and keeps the legally required records', async () => {
    const c = await customer('254733000002');
    await request(ctx.app).put('/v1/coverage/waitlist').set(bearer(c.t)).send({ lat: -1.2, lng: 36.8, join: true }).expect(200);
    await request(ctx.app).post('/v1/me/deletion').set(bearer(c.t)).send({ app: 'customer', confirm: 'DELETE' }).expect(201);
    expect(await processDueDeletions(deps, new Date(Date.now() + 29 * 86_400_000))).toEqual({ completed: 0, failed: 0 });
    ctx.authAdmin.failDelete = true;
    expect(await processDueDeletions(deps, new Date(Date.now() + 31 * 86_400_000))).toEqual({ completed: 0, failed: 1 });
    expect((await ctx.db.query('select status, failure_reason from public.account_deletion_requests where user_id = $1', [c.id])).rows[0])
      .toEqual({ status: 'failed', failure_reason: 'auth provider down' });
    ctx.authAdmin.failDelete = false;
    expect(await processDueDeletions(deps, new Date(Date.now() + 31 * 86_400_000))).toEqual({ completed: 1, failed: 0 });
    const p = (await ctx.db.query('select phone_e164, full_name, status from public.profiles where id = $1', [c.id])).rows[0];
    expect(p).toEqual({ phone_e164: null, full_name: null, status: 'deleted' });
    expect((await ctx.db.query('select count(*)::int c from public.user_roles where user_id = $1', [c.id])).rows[0].c).toBe(0);
    expect((await ctx.db.query('select count(*)::int c from public.service_area_waitlist where user_id = $1', [c.id])).rows[0].c).toBe(0);
    expect((await ctx.db.query('select count(*)::int c from public.consents where user_id = $1', [c.id])).rows[0].c).toBe(1); // retained
    expect(ctx.authAdmin.deleted).toEqual([c.id]);
    const req = (await ctx.db.query('select status, attempts, retained from public.account_deletion_requests where user_id = $1', [c.id])).rows[0];
    expect(req).toMatchObject({ status: 'completed', attempts: 2, retained: ['payments', 'fraud', 'disputes', 'consents', 'audit'] });
    // The record of the deletion can't be removed or reopened.
    await expect(ctx.db.query('delete from public.account_deletion_requests where user_id = $1', [c.id])).rejects.toThrow(/cannot be deleted/);
    await expect(ctx.db.query(`update public.account_deletion_requests set status = 'scheduled' where user_id = $1`, [c.id])).rejects.toThrow(/already completed/);
    const actions = (await ctx.db.query(`select action from public.audit_log where account_id = $1 and action like 'account.%' order by id`, [c.id])).rows.map((r) => r.action);
    expect(actions).toEqual(['account.deletion_requested', 'account.personal_data_erased', 'account.personal_data_erased', 'account.deleted']);
  });

  it('the database enforces at least 30 days of grace', async () => {
    const id = randomUUID();
    await expect(ctx.db.query(`insert into public.account_deletion_requests (user_id, app, scheduled_for) values ($1, 'shop', now() + interval '1 day')`, [id]))
      .rejects.toThrow(/deletion_grace_period/);
  });
});

describe('personal data export', () => {
  it('downloads the person’s own data as JSON and records that it was given', async () => {
    const c = await customer('254744000001');
    const other = await customer('254744000002');
    const res = await request(ctx.app).get('/v1/me/export?app=customer').set(bearer(c.t));
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="mtaani-my-data-\d{4}-\d{2}-\d{2}\.json"/);
    expect(res.headers['cache-control']).toBe('no-store');
    const doc = JSON.parse(res.text);
    expect(doc).toMatchObject({ format: 'mtaani.personal-data-export', account: { id: c.id, phone: '+254744000001', fullName: 'Test Person' }, roles: [{ role: 'customer' }] });
    expect(res.text).not.toContain(other.id);
    expect((await ctx.db.query('select app from public.data_export_requests where user_id = $1', [c.id])).rows).toEqual([{ app: 'customer' }]);
    await request(ctx.app).get('/v1/me/export').expect(401);
  });

  it('staff with the permission see privacy requests with masked ids; others cannot', async () => {
    const support = await staffUser(ctx.db, 'customer_support');
    const ops = await staffUser(ctx.db, 'ops_manager');
    await request(ctx.app).get('/v1/admin/privacy-requests').set(bearer(ops.token)).expect(403);
    const res = await request(ctx.app).get('/v1/admin/privacy-requests').set(bearer(support.token)).expect(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const i of res.body.items) expect(i.userId).toMatch(/^[0-9a-f]{8}…$/);
  });
});

describe('app release policy (H-8)', () => {
  it('a change needs a second person, then applies to that app and platform only', async () => {
    const ops = await staffUser(ctx.db, 'ops_manager');
    const sa = await staffUser(ctx.db, 'super_admin');
    const bad = await request(ctx.app).post('/v1/admin/app-releases/change-requests').set(bearer(ops.token)).set('idempotency-key', key())
      .send({ app: 'rider', platform: 'android', minSupportedVersion: '2.0.0', latestVersion: '1.0.0', storeUrl: null, message: null, reason: 'test' });
    expect(bad.status).toBe(400);
    const body = { app: 'rider', platform: 'android', minSupportedVersion: '1.1.0', latestVersion: '1.2.0', storeUrl: 'https://play.google.com/store/apps/details?id=ke.mtaani.rider', message: 'Update for the new job screen.', reason: 'Job screen fix' };
    const req = await request(ctx.app).post('/v1/admin/app-releases/change-requests').set(bearer(ops.token)).set('idempotency-key', key()).send(body);
    expect(req.status).toBe(202);
    let list = await request(ctx.app).get('/v1/admin/app-releases').set(bearer(ops.token));
    expect(list.body.items).toHaveLength(6);
    expect(list.body.items.find((i: { app: string; platform: string }) => i.app === 'rider' && i.platform === 'android')).toMatchObject({ minSupportedVersion: null, pendingApprovalRef: req.body.approvalRef });
    expect((await approve(req.body.approvalRef, sa.token)).status).toBe(200);
    list = await request(ctx.app).get('/v1/admin/app-releases').set(bearer(ops.token));
    expect(list.body.items.find((i: { app: string; platform: string }) => i.app === 'rider' && i.platform === 'android')).toMatchObject({ minSupportedVersion: '1.1.0', approvalRef: req.body.approvalRef });
    // A fresh app instance (no cached policy) enforces it for rider/android only.
    const app = createApp({ env: testEnv(), db: ctx.db, logger: captureLogger().logger, sms: new FakeSms(), authAdmin: new FakeAuthAdmin(ctx.db) });
    expect((await request(app).get('/v1/me').set('x-client', 'rider/1.0.9 (9) android')).status).toBe(426);
    expect((await request(app).get('/v1/me').set('x-client', 'shop/1.0.9 (9) android')).status).toBe(401);
    await ctx.db.query('delete from public.app_release_policies');
  });
});

describe('legal documents (B-18)', () => {
  it('serves drafts before sign-in, marked as drafts, with the entity name pending', async () => {
    const res = await request(ctx.app).get('/v1/public/legal/terms').expect(200);
    expect(res.body).toMatchObject({ id: 'terms', status: 'draft', legalEntityName: null });
    expect(res.body.markdown).toContain('DRAFT — awaiting review by Kenyan legal counsel');
    expect(res.body.markdown).toContain('[Registered legal entity name — pending confirmation]');
    await request(ctx.app).get('/v1/public/legal/cookies').expect(400);
  });
  it('uses the configured legal entity name', async () => {
    const app = createApp({ env: { ...testEnv(), LEGAL_ENTITY_NAME: 'Configured Entity' }, db: ctx.db, logger: captureLogger().logger, sms: new FakeSms(), authAdmin: new FakeAuthAdmin(ctx.db) });
    const res = await request(app).get('/v1/public/legal/privacy');
    expect(res.body.legalEntityName).toBe('Configured Entity');
    expect(res.body.markdown).toContain('**Configured Entity**');
  });
});
