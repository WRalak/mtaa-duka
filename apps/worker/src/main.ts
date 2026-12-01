import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import pino from 'pino';
import { z } from 'zod';
import { runApprovalEscalation } from './jobs/approval-escalation';
import { createPool } from './lib/db';
import { JOBS, QUEUES } from './queues';

const env = z
  .object({
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url(),
    LOG_LEVEL: z.string().default('info'),
  })
  .parse(process.env);

const logger = pino({ level: env.LOG_LEVEL, base: { service: 'mtaani-worker' } });
const db = createPool(env.DATABASE_URL);
const connection = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });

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
worker.on('failed', (job, err) => logger.error({ job: job?.name, err: err.message }, 'job failed'));

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await worker.close();
    await approvals.close();
    await Promise.all([db.end(), connection.quit()]);
    process.exit(0);
  });
}
logger.info('worker started');
