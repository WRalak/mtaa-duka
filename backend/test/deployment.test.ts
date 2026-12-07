import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { policyReader } from '../src/modules/releases/releases.service';
import { FakeAuthAdmin, FakeSms, captureLogger, setup, testEnv } from './helpers';

let ctx: Awaited<ReturnType<typeof setup>>;
beforeAll(async () => {
  ctx = await setup();
});
afterAll(async () => ctx?.db.end());

describe('release reporting', () => {
  it('every response names the running build', async () => {
    const res = await request(ctx.app).get('/nope');
    expect(res.headers['x-mtaani-version']).toBe('0.0.0+local');
  });
  it('liveness reports version, commit and environment without touching dependencies', async () => {
    const res = await request(ctx.app).get('/health/live');
    expect(res.body).toEqual({ status: 'ok', checks: {}, version: '0.0.0', sha: 'local', env: 'development' });
  });
  it('readiness fails while draining, so the host stops routing traffic before shutdown', async () => {
    const { logger } = captureLogger();
    const app = createApp({ env: testEnv(), db: ctx.db, logger, sms: new FakeSms(), authAdmin: new FakeAuthAdmin(ctx.db) }, { draining: () => true });
    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.checks).toEqual({ database: 'ok', accepting_traffic: 'fail' });
  });
});

describe('client version gate (H-8)', () => {
  it('is off while no release policy is configured', async () => {
    const res = await request(ctx.app).get('/v1/me').set('x-client', 'customer/0.0.1 (1) android');
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
  it('answers 426 below the minimum for that app and platform only, with the store link and message', async () => {
    await ctx.db.query(
      `insert into public.app_release_policies (app, platform, min_supported_version, latest_version, store_url, message)
       values ('customer', 'android', '1.2.0', '1.3.0', 'https://play.google.com/store/apps/details?id=ke.mtaani.customer', 'This update fixes checkout.')`,
    );
    const { logger } = captureLogger();
    const app = createApp({ env: testEnv(), db: ctx.db, logger, sms: new FakeSms(), authAdmin: new FakeAuthAdmin(ctx.db) });
    const old = await request(app).get('/v1/me').set('x-client', 'customer/1.1.9 (40) android');
    expect(old.status).toBe(426);
    expect(old.body.error).toMatchObject({
      code: 'UPGRADE_REQUIRED', message: 'This update fixes checkout.',
      details: { app: 'customer', platform: 'android', minimum: '1.2.0', storeUrl: 'https://play.google.com/store/apps/details?id=ke.mtaani.customer' },
    });
    // Same version on iOS, another app, no header: not gated (each app and platform is configured on its own).
    for (const h of ['customer/1.2.0 (41) android', 'customer/1.1.9 (40) ios', 'shop/0.1.0 (1) android', undefined]) {
      const r = request(app).get('/v1/me');
      const res = await (h ? r.set('x-client', h) : r);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
    // An outdated app can still ask what to do: the public release check is never gated.
    const check = await request(app).get('/v1/public/app-release?app=customer&platform=android&version=1.1.9').set('x-client', 'customer/1.1.9 (40) android');
    expect(check.status).toBe(200);
    expect(check.body).toMatchObject({ updateRequired: true, updateAvailable: false, minimumSupportedVersion: '1.2.0', latestVersion: '1.3.0' });
    const optional = await request(app).get('/v1/public/app-release?app=customer&platform=android&version=1.2.5');
    expect(optional.body).toMatchObject({ updateRequired: false, updateAvailable: true });
    const current = await request(app).get('/v1/public/app-release?app=customer&platform=android&version=1.3.0');
    expect(current.body).toMatchObject({ updateRequired: false, updateAvailable: false, installedVersion: '1.3.0' });
    await ctx.db.query('delete from public.app_release_policies');
  });
  it('caches the policies', async () => {
    let calls = 0;
    const db = { query: async () => (calls++, { rows: [] }) } as never;
    const read = policyReader(db, 60_000);
    await read();
    await read();
    expect(calls).toBe(1);
  });
});

describe('API documentation and environment safety', () => {
  it('serves the contract and Swagger UI outside production', async () => {
    const spec = await request(ctx.app).get('/openapi.json');
    expect(spec.body.openapi).toMatch(/^3\.1/);
    const ui = await request(ctx.app).get('/docs/');
    expect(ui.status).toBe(200);
    expect(ui.text).toContain('swagger');
  });
  it('hides the docs in production by default', async () => {
    const env = loadEnv({ ...process.env, NODE_ENV: 'test', APP_ENV: 'production', DATABASE_URL: 'postgres://x@localhost/x', SUPABASE_JWT_SECRET: 'x'.repeat(32), ADMIN_URL: 'https://admin.mtaani.co.ke' });
    expect(env.apiDocsEnabled).toBe(false);
  });
  it('refuses production settings that point at localhost', () => {
    expect(() => loadEnv({ APP_ENV: 'production', DATABASE_URL: 'postgres://x@localhost/x', SUPABASE_JWT_SECRET: 'x'.repeat(32) })).toThrow(/localhost/);
  });
});

it('a variable left blank, as in .env.example, counts as not set', () => {
  const env = loadEnv({ DATABASE_URL: 'postgres://postgres@localhost:54329/x', SUPABASE_JWT_SECRET: 'x'.repeat(32), AT_API_KEY: '', SENTRY_DSN: ' ', MPESA_CALLBACK_BASE_URL: '' });
  expect(env.AT_API_KEY).toBeUndefined();
  expect(env.SENTRY_DSN).toBeUndefined();
  expect(env.APP_ENV).toBe('development');
});
