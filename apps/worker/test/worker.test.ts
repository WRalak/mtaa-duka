import { randomUUID } from 'node:crypto';
import { createApproval, createPool, getApproval, type Db } from '@mtaani/db';
import { createAuthUser, resetTestDatabase, testDatabaseUrl } from '@mtaani/db/testing';
import { Queue, QueueEvents, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runEscalateApprovals } from '../src/jobs/escalateApprovals';
import { JOBS } from '../src/queues';

let db: Db;
beforeAll(async () => {
  db = createPool(testDatabaseUrl());
  await resetTestDatabase(db);
});
afterAll(async () => db.end());

describe('approvals.escalate', () => {
  it('escalates only past-due pending requests and never approves them', async () => {
    const maker = randomUUID();
    await createAuthUser(db, maker);
    const due = await createApproval(db, {
      action: 'hold.release',
      payload: { hold: 'H-311' },
      reason: 'r',
      requestedBy: maker,
      requesterRole: 'ops_manager',
      dueInSeconds: 0,
    });
    const notDue = await createApproval(db, {
      action: 'hold.release',
      payload: { hold: 'H-315' },
      reason: 'r',
      requestedBy: maker,
      requesterRole: 'ops_manager',
      dueInSeconds: 3600,
    });
    const { escalated } = await runEscalateApprovals(db);
    expect(escalated).toEqual([due.ref]);
    expect((await getApproval(db, due.ref))?.status).toBe('escalated');
    expect((await getApproval(db, notDue.ref))?.status).toBe('pending');
  });

  it('runs through BullMQ against Redis', async () => {
    const url = process.env.TEST_REDIS_URL;
    if (!url) return; // Redis-backed check runs locally (scripts/test-db.sh) and in CI.
    const connection = new Redis(url, { maxRetriesPerRequest: null });
    const name = `approvals-test-${Date.now()}`;
    const q = new Queue(name, { connection });
    const events = new QueueEvents(name, { connection });
    const w = new Worker(name, async () => runEscalateApprovals(db), { connection });
    await events.waitUntilReady();
    const job = await q.add(JOBS.escalateOverdue, {});
    const result = await job.waitUntilFinished(events, 10_000);
    expect(result).toHaveProperty('escalated');
    await w.close();
    await events.close();
    await q.obliterate({ force: true });
    await q.close();
    await connection.quit();
  });
});

describe('no automatic money movement (D-5, D-16, D-18)', () => {
  it('no worker source touches holds, payouts or float', () => {
    const dir = join(import.meta.dirname, '..', 'src');
    const files = readdirSync(dir, { recursive: true })
      .filter((f) => String(f).endsWith('.ts'))
      .map((f) => readFileSync(join(dir, String(f)), 'utf8'));
    // Comments may mention them; code must not.
    const code = files.map((s) => s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('\n');
    expect(code).not.toMatch(/fund_holds|release_hold|payouts|float_transfers|b2c/i);
  });
});
