import { createPool } from '@mtaani/db';
import { Redis } from 'ioredis';
import { createApp } from './app';
import { loadEnv } from './env';
import { createLogger } from './lib/logger';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const db = createPool(env.DATABASE_URL);
const redis = env.REDIS_URL ? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 2 }) : undefined;
const server = createApp({ env, db, logger, redis }).listen(env.PORT, () =>
  logger.info({ port: env.PORT }, 'api listening'),
);

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    logger.info({ sig }, 'shutting down');
    server.close(() => void Promise.all([db.end(), redis?.quit()]).finally(() => process.exit(0)));
  });
}
