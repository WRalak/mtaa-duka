import { randomUUID } from 'node:crypto';
import { createAuthUser } from '@mtaani/supabase-client/testing';
import type { Db } from '../src/database/db';
import { recordAudit } from '../src/modules/audit-logs/audit.repository';
import { requestApproval as createApproval } from '../src/modules/administration/approvals.service';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { setup, staffUser, token } from './helpers';

let ctx: Awaited<ReturnType<typeof setup>>;
let db: Db;
beforeEach(async () => {
  if (ctx) await ctx.db.end();
  ctx = await setup();
  db = ctx.db;
});
afterAll(async () => ctx?.db.end());

describe('errors and health', () => {
  it('unknown routes return the standard error envelope with a request id', async () => {
    const res = await request(ctx.app).get('/nope').set('x-request-id', 'req_test_12345');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: 'NOT_FOUND', message: expect.any(String), requestId: 'req_test_12345' },
    });
  });
  it('readiness checks the database', async () => {
    const res = await request(ctx.app).get('/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.checks.database).toBe('ok');
  });
  it('rejects malformed JSON as a validation error', async () => {
    const t = await token();
    const res = await request(ctx.app)
      .get('/v1/me')
      .set('authorization', `Bearer ${t}`)
      .set('content-type', 'application/json')
      .send('{bad');
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('authentication', () => {
  it('requires a valid Supabase token', async () => {
    expect((await request(ctx.app).get('/v1/me')).body.error.code).toBe('UNAUTHENTICATED');
    const forged = await token({ secret: 'another-secret-another-secret-another-1' });
    expect((await request(ctx.app).get('/v1/me').set('authorization', `Bearer ${forged}`)).status).toBe(401);
    const expired = await token({ expiresIn: '-1m' });
    expect((await request(ctx.app).get('/v1/me').set('authorization', `Bearer ${expired}`)).status).toBe(401);
  });

  it('/v1/me reads the profile through RLS and masks the phone', async () => {
    const id = randomUUID();
    await createAuthUser(db, id);
    await db.query(
      `insert into public.profiles (id, phone_e164, full_name) values ($1, '+254712345678', 'Wanjiru')`,
      [id],
    );
    const res = await request(ctx.app)
      .get('/v1/me')
      .set('authorization', `Bearer ${await token({ sub: id })}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id,
      roles: ['customer'],
      staffRole: null,
      profile: { fullName: 'Wanjiru', phoneMasked: '+254 7•• ••• 678' },
    });
  });
});

describe('staff access (RBAC + MFA)', () => {
  it('customers cannot reach admin routes', async () => {
    const res = await request(ctx.app)
      .get('/v1/admin/approvals')
      .set('authorization', `Bearer ${await token()}`);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
  it('staff without a second factor are told to complete MFA', async () => {
    const t = await token({ roles: ['staff'], staffRole: 'finance_manager', aal: 'aal1' });
    const res = await request(ctx.app).get('/v1/admin/approvals').set('authorization', `Bearer ${t}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('MFA_REQUIRED');
  });
});

describe('approvals inbox (A16) — maker-checker over HTTP', () => {
  async function seed() {
    const maker = await staffUser(db, 'finance_manager');
    const checker = await staffUser(db, 'finance_manager');
    const ops = await staffUser(db, 'ops_manager');
    const apr = await createApproval(db, {
      action: 'float.topup',
      payload: { amountKsh: 400000 },
      reason: 'Float below 48 h need',
      requestedBy: maker.id,
      requesterRole: 'finance_manager',
      dueInSeconds: 3600,
    });
    return { maker, checker, ops, apr };
  }

  it('lists the request for a different finance approver but not for the maker', async () => {
    const { maker, checker, apr } = await seed();
    const forChecker = await request(ctx.app)
      .get('/v1/admin/approvals')
      .set('authorization', `Bearer ${checker.token}`);
    expect(forChecker.body.items.map((i: { ref: string }) => i.ref)).toEqual([apr.ref]);
    const forMaker = await request(ctx.app)
      .get('/v1/admin/approvals')
      .set('authorization', `Bearer ${maker.token}`);
    expect(forMaker.body.items).toEqual([]);
  });

  it('the maker cannot approve their own request', async () => {
    const { maker, apr } = await seed();
    const res = await request(ctx.app)
      .post(`/v1/admin/approvals/${apr.ref}/approve`)
      .set('authorization', `Bearer ${maker.token}`)
      .set('idempotency-key', 'k-self-approve-1')
      .send({ note: 'looks fine' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('SELF_APPROVAL_FORBIDDEN');
  });

  it('roles outside the policy cannot decide', async () => {
    const { ops, apr } = await seed();
    const res = await request(ctx.app)
      .post(`/v1/admin/approvals/${apr.ref}/approve`)
      .set('authorization', `Bearer ${ops.token}`)
      .set('idempotency-key', 'k-ops-approve-1')
      .send({ note: 'looks fine' });
    expect(res.body.error.code).toBe('ROLE_NOT_ALLOWED');
  });

  it('needs an Idempotency-Key and a decision note', async () => {
    const { checker, apr } = await seed();
    const noKey = await request(ctx.app)
      .post(`/v1/admin/approvals/${apr.ref}/approve`)
      .set('authorization', `Bearer ${checker.token}`)
      .send({ note: 'ok fine' });
    expect(noKey.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    const noNote = await request(ctx.app)
      .post(`/v1/admin/approvals/${apr.ref}/approve`)
      .set('authorization', `Bearer ${checker.token}`)
      .set('idempotency-key', 'k-no-note-1')
      .send({ note: '' });
    expect(noNote.body.error.code).toBe('VALIDATION_FAILED');
  });

  it('approves once; a retry with the same key replays; a different body with the same key is refused', async () => {
    const { checker, apr } = await seed();
    const send = (note: string) =>
      request(ctx.app)
        .post(`/v1/admin/approvals/${apr.ref}/approve`)
        .set('authorization', `Bearer ${checker.token}`)
        .set('idempotency-key', 'k-approve-001')
        .send({ note });
    const first = await send('Forecast checked');
    expect(first.status).toBe(200);
    expect(first.body.status).toBe('approved');
    const replay = await send('Forecast checked');
    expect(replay.headers['idempotent-replayed']).toBe('true');
    expect(replay.body).toEqual(first.body);
    const reused = await send('Different note');
    expect(reused.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    const again = await request(ctx.app)
      .post(`/v1/admin/approvals/${apr.ref}/reject`)
      .set('authorization', `Bearer ${checker.token}`)
      .set('idempotency-key', 'k-reject-002')
      .send({ note: 'changed my mind' });
    expect(again.body.error.code).toBe('APPROVAL_NOT_PENDING');
  });
});

describe('audit log (A18)', () => {
  it('super admins see all entries; other staff see only their own; viewing is audited', async () => {
    const sa = await staffUser(db, 'super_admin');
    const fin = await staffUser(db, 'finance_manager');
    await recordAudit(db, {
      actorId: fin.id,
      actorKind: 'staff',
      action: 'ledger.adjustment.posted',
      actionGroup: 'money',
      transactionRef: 'JE-1',
    });
    await recordAudit(db, {
      actorId: sa.id,
      actorKind: 'staff',
      action: 'staff.invited',
      actionGroup: 'staff',
    });
    const all = await request(ctx.app)
      .get('/v1/admin/audit?limit=50')
      .set('authorization', `Bearer ${sa.token}`);
    expect(all.body.items.map((i: { action: string }) => i.action)).toEqual(
      expect.arrayContaining(['ledger.adjustment.posted', 'staff.invited']),
    );
    const own = await request(ctx.app)
      .get('/v1/admin/audit?limit=50')
      .set('authorization', `Bearer ${fin.token}`);
    expect(own.body.items.every((i: { actorId: string }) => i.actorId === fin.id)).toBe(true);
    const views = await request(ctx.app)
      .get('/v1/admin/audit?action=audit.viewed')
      .set('authorization', `Bearer ${sa.token}`);
    expect(views.body.items.length).toBeGreaterThanOrEqual(2);
  });
  it('filters by transaction', async () => {
    const sa = await staffUser(db, 'super_admin');
    await recordAudit(db, {
      actorId: null,
      actorKind: 'system',
      action: 'hold.placed',
      actionGroup: 'holds_and_approvals',
      transactionRef: 'H-320',
    });
    const res = await request(ctx.app)
      .get('/v1/admin/audit?transaction=H-320')
      .set('authorization', `Bearer ${sa.token}`);
    expect(res.body.items).toHaveLength(1);
  });
});

describe('payments flag (D-17)', () => {
  it('is sandbox and never moves real money until sign-off', async () => {
    const fin = await staffUser(db, 'finance_manager');
    const res = await request(ctx.app)
      .get('/v1/admin/payments/mode')
      .set('authorization', `Bearer ${fin.token}`);
    expect(res.body).toEqual({
      mode: 'sandbox',
      movesRealMoney: false,
      legalSignoff: false,
      safaricomSignoff: false,
    });
  });
});

describe('logging', () => {
  it('masks phone numbers in log lines but leaves ids alone', async () => {
    const { logger, lines } = (await import('./helpers')).captureLogger();
    const uuid = '3f1c2a7b-0d4e-4a1b-9c2d-712345678901';
    logger.info({ phone: '+254712345678', other: '0712 345 678', id: uuid }, 'customer 0722018334 called');
    const line = lines.join('');
    expect(line).not.toContain('712345678"');
    expect(line).toContain('+254 7•• ••• 678');
    expect(line).toContain('+254 7•• ••• 334');
    expect(line).toContain(uuid);
  });
});
