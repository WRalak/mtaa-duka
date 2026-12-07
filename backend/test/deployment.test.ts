import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { minSupportedReader } from '../src/common/middleware/client-version';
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

describe('client version gate', () => {
  it('is off while clients.min_supported is not published', async () => {
    const res = await request(ctx.app).get('/v1/me').set('x-client', 'customer/0.0.1 (1) android');
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
  it('answers 426 below the published minimum, and lets newer and header-less requests through', async () => {
    await ctx.db.query(
      `insert into public.config_values (key, value, version, status, label, description, effective_from)
       values ('clients.min_supported', '{"customer": "1.2.0"}', 1, 'published', 'pilot', 'test', now())`,
    );
    const { logger } = captureLogger();
    const app = createApp({ env: testEnv(), db: ctx.db, logger, sms: new FakeSms(), authAdmin: new FakeAuthAdmin(ctx.db) });
    const old = await request(app).get('/v1/me').set('x-client', 'customer/1.1.9 (40) android');
    expect(old.status).toBe(426);
    expect(old.body.error).toMatchObject({ code: 'UPGRADE_REQUIRED', details: { app: 'customer', minimum: '1.2.0' } });
    for (const h of ['customer/1.2.0 (41) android', 'shop/0.1.0', undefined]) {
      const r = request(app).get('/v1/me');
      const res = await (h ? r.set('x-client', h) : r);
      expect(res.body.error.code).toBe('UNAUTHENTICATED');
    }
    await ctx.db.query(`delete from public.config_values where key = 'clients.min_supported'`).catch(() => undefined);
  });
  it('caches the published minimum', async () => {
    let calls = 0;
    const db = { query: async () => (calls++, { rows: [] }) } as never;
    const read = minSupportedReader(db, 60_000);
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
