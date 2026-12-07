import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createAuthUser, resetTestDatabase, testDatabaseUrl } from '@mtaani/supabase-client/testing';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runApprovalEscalation } from '../../src/jobs/approval-escalation';
import { createPool, type Db } from '../../src/database/db';
import { JOBS } from '../../src/jobs/queues';

let db: Db;
beforeAll(async () => {
  db = createPool(testDatabaseUrl());
  await resetTestDatabase(db);
});
afterAll(async () => db.end());

async function createRequest(maker: string, hold: string, dueSeconds: number): Promise<string> {
  const res = await db.query<{ ref: string }>(
    `insert into public.approval_requests (action, payload, reason, required_roles, requested_by, due_at)
     values ('hold.release', $1, 'release requested', '{finance_manager,super_admin}', $2, now() + make_interval(secs => $3)) returning ref`,
    [JSON.stringify({ hold }), maker, dueSeconds],
  );
  return res.rows[0]!.ref;
}
const statusOf = async (ref: string) => (await db.query('select status from public.approval_requests where ref = $1', [ref])).rows[0]?.status;

describe('approval-escalation', () => {
  it('escalates only past-due pending requests, audits it, and never approves', async () => {
    const maker = randomUUID();
    await createAuthUser(db, maker);
    const due = await createRequest(maker, 'H-311', 0);
    const notDue = await createRequest(maker, 'H-315', 3600);
    expect(await runApprovalEscalation(db)).toEqual({ escalated: [due] });
    expect(await statusOf(due)).toBe('escalated');
    expect(await statusOf(notDue)).toBe('pending');
    const audit = await db.query(`select count(*)::int as n from public.audit_log where action = 'approval.escalated' and transaction_ref = $1`, [due]);
    expect(audit.rows[0].n).toBe(1);
    const approved = await db.query(`select count(*)::int as n from public.approval_requests where status = 'approved'`);
    expect(approved.rows[0].n).toBe(0);
  });

  it('runs through BullMQ against Redis', async () => {
    const url = process.env.TEST_REDIS_URL;
    if (!url) return; // Redis-backed check runs locally (scripts/test-db.sh) and in CI.
    const connection = new Redis(url, { maxRetriesPerRequest: null });
    const name = `approvals-test-${Date.now()}`;
    const q = new Queue(name, { connection });
    const events = new QueueEvents(name, { connection });
    const w = new Worker(name, async () => runApprovalEscalation(db), { connection });
    await events.waitUntilReady();
    const job = await q.add(JOBS.approvalEscalation, {});
    expect(await job.waitUntilFinished(events, 10_000)).toHaveProperty('escalated');
    await w.close();
    await events.close();
    await q.obliterate({ force: true });
    await q.close();
    await connection.quit();
  });
});

describe('no automatic money movement (D-5, D-16, D-17, D-18)', () => {
  it('no worker code touches holds, payouts, float or B2C', () => {
    const dir = join(import.meta.dirname, '..', '..', 'src', 'jobs');
    const code = readdirSync(dir, { recursive: true })
      .filter((f) => String(f).endsWith('.ts'))
      .map((f) => readFileSync(join(dir, String(f)), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))
      .join('\n');
    expect(code).not.toMatch(/fund_holds|release_hold|payouts|float_transfers|b2c/i);
  });
});

describe('heartbeat', () => {
  it('writes the release with a TTL so monitoring can tell when the worker stops', async () => {
    const url = process.env.TEST_REDIS_URL;
    if (!url) return;
    const { HEARTBEAT_KEY, startHeartbeat } = await import('../../src/jobs/heartbeat');
    const redis = new Redis(url);
    const stop = startHeartbeat(redis, '1.0.0+abc', 1000);
    await new Promise((r) => setTimeout(r, 100));
    expect(JSON.parse((await redis.get(HEARTBEAT_KEY))!)).toMatchObject({ release: '1.0.0+abc' });
    const ttl = await redis.pttl(HEARTBEAT_KEY);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3000);
    stop();
    await redis.del(HEARTBEAT_KEY);
    await redis.quit();
  });
});
