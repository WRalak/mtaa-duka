import { createServer } from 'node:http';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { createPool } from './lib/db';
import { createLogger } from './lib/logger';
import { createRedis } from './lib/redis';
import { attachRealtime } from './realtime';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const db = createPool(env.DATABASE_URL);
const redis = env.REDIS_URL ? createRedis(env.REDIS_URL) : undefined;

const server = createServer(createApp({ env, db, logger, redis }));
const io = attachRealtime(server, { env, logger, redis });
server.listen(env.PORT, () => logger.info({ port: env.PORT }, 'api listening'));

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    logger.info({ sig }, 'shutting down');
    io.close();
    server.close(() => void Promise.all([db.end(), redis?.quit()]).finally(() => process.exit(0)));
  });
}
