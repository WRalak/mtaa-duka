import * as Sentry from '@sentry/node';
import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import pino from 'pino';
import { WorkerEnv } from './config/worker-env';
import { startHeartbeat } from './jobs/heartbeat';
import { runApprovalEscalation } from './jobs/approval-escalation';
import { createPool } from './database/db';
import { JOBS, QUEUES } from './jobs/queues';

// `KEY=` in an env file means "not set", as in .env.example.
const env = WorkerEnv.parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== undefined && v.trim() !== '')));
const release = `${env.APP_VERSION}+${env.GIT_SHA.slice(0, 12)}`;
if (env.SENTRY_DSN) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.APP_ENV,
    release: `mtaani-worker@${release}`,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    initialScope: { tags: { service: 'mtaani-worker' } },
  });
}

const logger = pino({ level: env.LOG_LEVEL, base: { service: 'mtaani-worker', release, appEnv: env.APP_ENV } });
const db = createPool(env.DATABASE_URL, 5);
const connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
const stopHeartbeat = startHeartbeat(connection, release);

const approvals = new Queue(QUEUES.approvals, { connection });
await approvals.upsertJobScheduler(
  'escalate-every-minute',
  { every: 60_000 },
  { name: JOBS.approvalEscalation },
);

const worker = new Worker(
  QUEUES.approvals,
  async (job) => {
    if (job.name === JOBS.approvalEscalation) return runApprovalEscalation(db);
    throw new Error(`unknown job ${job.name}`);
  },
  { connection, concurrency: 1 },
);
worker.on('completed', (job, result) => logger.info({ job: job.name, result }, 'job completed'));
worker.on('failed', (job, err) => {
  logger.error({ job: job?.name, err: err.message }, 'job failed');
  if (env.SENTRY_DSN) Sentry.captureException(err, { tags: { job: job?.name ?? 'unknown' } });
});

/** Graceful stop: finish the running job (BullMQ close waits), then release connections. Forced exit after 25 s. */
let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    if (stopping) return;
    stopping = true;
    logger.info({ sig }, 'worker stopping');
    setTimeout(() => process.exit(1), 25_000).unref();
    stopHeartbeat();
    await worker.close();
    await approvals.close();
    await Promise.all([db.end(), connection.quit(), env.SENTRY_DSN ? Sentry.flush(2000) : undefined]);
    process.exit(0);
  });
}
logger.info('worker started');
