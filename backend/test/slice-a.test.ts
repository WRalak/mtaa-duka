import { randomUUID } from 'node:crypto';
import { createAuthUser } from '@mtaani/supabase-client/testing';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../src/database/db';
import { setup, staffUser, token } from './helpers';

let ctx: Awaited<ReturnType<typeof setup>>;
let db: Db;
beforeEach(async () => {
  if (ctx) await ctx.db.end();
  ctx = await setup();
  db = ctx.db;
});
afterAll(async () => ctx?.db.end());

const bearer = (t: string) => ({ authorization: `Bearer ${t}` });

async function phoneUser(phone = '254712345678') {
  const id = randomUUID();
  await createAuthUser(db, id);
  return { id, t: await token({ sub: id, roles: [], phone }) };
}

describe('access-token hook (roles in the JWT)', () => {
  it('adds app roles, and the staff role only for active staff', async () => {
    const u = randomUUID();
    await createAuthUser(db, u);
    await db.query(`insert into public.user_roles (user_id, role) values ($1, 'customer'), ($1, 'staff')`, [u]);
    await db.query(`insert into public.staff_members (user_id, staff_role, status) values ($1, 'finance_manager', 'invited')`, [u]);
    const hook = async () => (await db.query(`select public.custom_access_token_hook($1) as r`, [JSON.stringify({ user_id: u, claims: { sub: u, app_metadata: { provider: 'phone' } } })])).rows[0].r;
    let r = await hook();
    expect(r.claims.app_metadata).toEqual({ provider: 'phone', app_roles: ['customer'], staff_role: null });
    await db.query(`update public.staff_members set status = 'active' where user_id = $1`, [u]);
    r = await hook();
    expect(r.claims.app_metadata).toMatchObject({ app_roles: ['customer', 'staff'], staff_role: 'finance_manager' });
  });
});

describe('customer sign-up (C03–C04)', () => {
  it('registers from the verified phone, grants the customer role and records consent', async () => {
    const { id, t } = await phoneUser();
    const res = await request(ctx.app).post('/v1/me/register').set(bearer(t)).send({ app: 'customer', termsVersion: '2026-11', privacyVersion: '2026-11' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, refreshSession: true, profile: { phoneMasked: '+254 7•• ••• 678' } });
    const roles = await db.query('select role from public.user_roles where user_id = $1', [id]);
    expect(roles.rows.map((r) => r.role)).toEqual(['customer']);
    const consents = await db.query('select kind from public.consents where user_id = $1 order by kind', [id]);
    expect(consents.rows.map((r) => r.kind)).toEqual(['privacy', 'terms']);
  });

  it('riders and shops get a profile but no role until their application is approved', async () => {
    const { id, t } = await phoneUser('254701552908');
    await request(ctx.app).post('/v1/me/register').set(bearer(t)).send({ app: 'rider', termsVersion: 'v1', privacyVersion: 'v1' }).expect(200);
    expect((await db.query('select count(*)::int n from public.user_roles where user_id = $1', [id])).rows[0].n).toBe(0);
  });

  it('refuses tokens without a verified phone', async () => {
    const t = await token({ roles: [] });
    const res = await request(ctx.app).post('/v1/me/register').set(bearer(t)).send({ app: 'customer', termsVersion: 'v1', privacyVersion: 'v1' });
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('updates profile preferences (C38)', async () => {
    const { t } = await phoneUser();
    await request(ctx.app).post('/v1/me/register').set(bearer(t)).send({ app: 'customer', termsVersion: 'v1', privacyVersion: 'v1' });
    const res = await request(ctx.app).patch('/v1/me').set(bearer(t)).send({ fullName: 'Wanjiru Kamau', locale: 'sw', dataSaver: true });
    expect(res.body.profile).toMatchObject({ fullName: 'Wanjiru Kamau', locale: 'sw', dataSaver: true });
  });
});

describe('change phone number (C42–C43)', () => {
  async function registered(phone = '254712345678') {
    const u = await phoneUser(phone);
    await request(ctx.app).post('/v1/me/register').set(bearer(u.t)).send({ app: 'customer', termsVersion: 'v1', privacyVersion: 'v1' });
    return u;
  }

  it('check refuses the same number and numbers that already have an account', async () => {
    const a = await registered('254712345678');
    await registered('254733410552');
    const same = await request(ctx.app).post('/v1/me/phone-change/check').set(bearer(a.t)).send({ newPhone: '0712 345 678' });
    expect(same.body.error.code).toBe('PHONE_UNCHANGED');
    const taken = await request(ctx.app).post('/v1/me/phone-change/check').set(bearer(a.t)).send({ newPhone: '0733410552' });
    expect(taken.body.error.code).toBe('PHONE_IN_USE');
    const ok = await request(ctx.app).post('/v1/me/phone-change/check').set(bearer(a.t)).send({ newPhone: '0722018334' });
    expect(ok.body).toEqual({ ok: true, newPhoneMasked: '+254 7•• ••• 334' });
    const bad = await request(ctx.app).post('/v1/me/phone-change/check').set(bearer(a.t)).send({ newPhone: '0812 34' });
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('complete copies the new verified number and notifies the old one by SMS', async () => {
    const a = await registered('254712345678');
    const after = await token({ sub: a.id, roles: ['customer'], phone: '254733410552' });
    const res = await request(ctx.app).post('/v1/me/phone-change/complete').set(bearer(after));
    expect(res.body).toEqual({ phoneMasked: '+254 7•• ••• 552', oldNumberNotified: true });
    expect(ctx.sms.sent).toEqual([{ to: '+254712345678', message: expect.stringContaining('+254 7•• ••• 552') }]);
    expect((await db.query('select phone_e164 from public.profiles where id = $1', [a.id])).rows[0].phone_e164).toBe('+254733410552');
  });

  it('still completes if the SMS provider is down, and records that the notice failed', async () => {
    const a = await registered('254712345678');
    ctx.sms.fail = true;
    const after = await token({ sub: a.id, roles: ['customer'], phone: '254733410552' });
    const res = await request(ctx.app).post('/v1/me/phone-change/complete').set(bearer(after));
    expect(res.body.oldNumberNotified).toBe(false);
    const audit = await db.query(`select count(*)::int n from public.audit_log where action = 'account.phone_change_notice_failed'`);
    expect(audit.rows[0].n).toBe(1);
  });
});

describe('staff invites (A22) and activation (A23–A24)', () => {
  const body = (role: string, email = 'grace.w@mtaani.co.ke') => ({ fullName: 'Grace Wambui', email, role, region: 'Kileleshwa' });

  it('only Super admins can invite', async () => {
    const fin = await staffUser(db, 'finance_manager');
    const res = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(fin.token)).set('idempotency-key', 'inv-00000001').send(body('customer_support'));
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('invites a support agent directly; the agent has no access until activation', async () => {
    const sa = await staffUser(db, 'super_admin');
    const res = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa.token)).set('idempotency-key', 'inv-00000002').send(body('customer_support'));
    expect(res.status).toBe(201);
    expect(res.body.staff).toMatchObject({ email: 'grace.w@mtaani.co.ke', role: 'customer_support', status: 'invited' });
    expect(ctx.authAdmin.invited).toEqual(['grace.w@mtaani.co.ke']);
    const userId = res.body.staff.userId;

    const inv = await request(ctx.app).get('/v1/staff/me/invitation').set(bearer(await token({ sub: userId, roles: [] })));
    expect(inv.body).toMatchObject({ role: 'customer_support', region: 'Kileleshwa', email: 'grace.w@mtaani.co.ke' });
    // Not yet MFA-verified → refused.
    const aal1 = await token({ sub: userId, roles: [], aal: 'aal1' });
    expect((await request(ctx.app).post('/v1/staff/me/activate').set(bearer(aal1))).body.error.code).toBe('MFA_REQUIRED');
    // After authenticator verification (AAL2) → active.
    const aal2 = await token({ sub: userId, roles: [], aal: 'aal2' });
    expect((await request(ctx.app).post('/v1/staff/me/activate').set(bearer(aal2))).body).toEqual({ refreshSession: true });
    const hook = (await db.query(`select public.custom_access_token_hook($1) as r`, [JSON.stringify({ user_id: userId, claims: {} })])).rows[0].r;
    expect(hook.claims.app_metadata).toMatchObject({ app_roles: ['staff'], staff_role: 'customer_support' });
    // Second activation is refused.
    expect((await request(ctx.app).post('/v1/staff/me/activate').set(bearer(aal2))).body.error.code).toBe('NOT_INVITED');
  });

  it('rejects non-Mtaani emails and duplicates', async () => {
    const sa = await staffUser(db, 'super_admin');
    const bad = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa.token)).set('idempotency-key', 'inv-00000003').send(body('verification', 'x@gmail.com'));
    expect(bad.body.error.code).toBe('VALIDATION_FAILED');
    await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa.token)).set('idempotency-key', 'inv-00000004').send(body('verification')).expect(201);
    const dup = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa.token)).set('idempotency-key', 'inv-00000005').send(body('verification'));
    expect(dup.body.error.code).toBe('ALREADY_STAFF');
  });

  it('a finance or super-admin role needs a second Super admin; approving sends the invite', async () => {
    const sa1 = await staffUser(db, 'super_admin');
    const sa2 = await staffUser(db, 'super_admin');
    const res = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa1.token)).set('idempotency-key', 'inv-00000006').send(body('finance_manager', 'amina.h@mtaani.co.ke'));
    expect(res.status).toBe(202);
    expect(res.body.approval).toMatchObject({ action: 'staff.role_change', status: 'pending' });
    expect(ctx.authAdmin.invited).toEqual([]);
    const ref = res.body.approval.ref;
    const self = await request(ctx.app).post(`/v1/admin/approvals/${ref}/approve`).set(bearer(sa1.token)).set('idempotency-key', 'apr-00000001').send({ note: 'Looks right' });
    expect(self.body.error.code).toBe('SELF_APPROVAL_FORBIDDEN');
    const ok = await request(ctx.app).post(`/v1/admin/approvals/${ref}/approve`).set(bearer(sa2.token)).set('idempotency-key', 'apr-00000002').send({ note: 'Confirmed with CEO' });
    expect(ok.body.status).toBe('approved');
    expect(ctx.authAdmin.invited).toEqual(['amina.h@mtaani.co.ke']);
    const staff = await db.query(`select staff_role, status from public.staff_members where email = 'amina.h@mtaani.co.ke'`);
    expect(staff.rows[0]).toEqual({ staff_role: 'finance_manager', status: 'invited' });
  });

  it('revoking a pending invite deactivates and blocks the account', async () => {
    const sa = await staffUser(db, 'super_admin');
    const res = await request(ctx.app).post('/v1/admin/staff/invites').set(bearer(sa.token)).set('idempotency-key', 'inv-00000007').send(body('verification'));
    const userId = res.body.staff.userId;
    await request(ctx.app).delete(`/v1/admin/staff/invites/${userId}`).set(bearer(sa.token)).expect(204);
    expect(ctx.authAdmin.banned).toEqual([userId]);
    expect((await request(ctx.app).get('/v1/admin/staff/invites').set(bearer(sa.token))).body.items).toEqual([]);
  });
});

describe('authenticator reset (N-19) and my security (A26)', () => {
  it('needs a second Super admin, then removes factors and ends sessions', async () => {
    const sa1 = await staffUser(db, 'super_admin');
    const sa2 = await staffUser(db, 'super_admin');
    const fin = await staffUser(db, 'finance_manager');
    await db.query(`insert into auth.sessions (user_id) values ($1), ($1)`, [fin.id]);
    const own = await request(ctx.app).post(`/v1/admin/staff/${sa1.id}/mfa-reset`).set(bearer(sa1.token)).set('idempotency-key', 'mfa-0000001').send({ reason: 'Lost phone' });
    expect(own.body.error.code).toBe('FORBIDDEN');
    const req = await request(ctx.app).post(`/v1/admin/staff/${fin.id}/mfa-reset`).set(bearer(sa1.token)).set('idempotency-key', 'mfa-0000002').send({ reason: 'Phone stolen, confirmed by call' });
    expect(req.status).toBe(202);
    expect(ctx.authAdmin.factorsDeletedFor).toEqual([]);
    await request(ctx.app).post(`/v1/admin/approvals/${req.body.approval.ref}/approve`).set(bearer(sa2.token)).set('idempotency-key', 'apr-0000003').send({ note: 'Verified by video call' }).expect(200);
    expect(ctx.authAdmin.factorsDeletedFor).toEqual([fin.id]);
    expect((await db.query('select count(*)::int n from auth.sessions where user_id = $1', [fin.id])).rows[0].n).toBe(0);
    expect((await db.query('select mfa_enrolled_at from public.staff_members where user_id = $1', [fin.id])).rows[0].mfa_enrolled_at).toBeNull();
  });

  it('lists sessions and ends other sessions but not the current one', async () => {
    const ops = await staffUser(db, 'ops_manager');
    const [cur, other] = (await db.query(`insert into auth.sessions (user_id, user_agent) values ($1, 'Chrome'), ($1, 'Safari') returning id`, [ops.id])).rows.map((r) => r.id as string);
    const t = await token({ sub: ops.id, roles: ['staff'], staffRole: 'ops_manager', aal: 'aal2', sessionId: cur });
    const view = await request(ctx.app).get('/v1/staff/me/security').set(bearer(t));
    expect(view.body.sessions).toHaveLength(2);
    expect(view.body.sessions.find((s: { current: boolean }) => s.current).id).toBe(cur);
    expect(view.body.access).toMatchObject({ role: 'ops_manager' });
    expect((await request(ctx.app).delete(`/v1/staff/me/sessions/${cur}`).set(bearer(t))).body.error.code).toBe('CONFLICT');
    expect((await request(ctx.app).post('/v1/staff/me/sessions/sign-out-others').set(bearer(t))).body).toEqual({ ended: 1 });
    expect((await db.query('select id from auth.sessions where user_id = $1', [ops.id])).rows.map((r) => r.id)).toEqual([cur]);
    expect(other).toBeTruthy();
  });
});
