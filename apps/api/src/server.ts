import { createServer } from 'node:http';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { createPool } from './database/db';
import { createLogger } from './common/logging/logger';
import { createRedis } from './database/redis';
import { AfricasTalkingSms, UnconfiguredSms } from './integrations/sms';
import { createAuthAdmin, unconfiguredAuthAdmin } from './integrations/supabase/auth-admin';
import { attachRealtime } from './realtime';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const db = createPool(env.DATABASE_URL);
const redis = env.REDIS_URL ? createRedis(env.REDIS_URL) : undefined;

const sms = env.AT_USERNAME && env.AT_API_KEY
  ? new AfricasTalkingSms({ username: env.AT_USERNAME, apiKey: env.AT_API_KEY, senderId: env.AT_SENDER_ID })
  : new UnconfiguredSms();
const authAdmin = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? createAuthAdmin(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY) : unconfiguredAuthAdmin;
if (sms instanceof UnconfiguredSms) logger.warn('SMS not configured: AT_USERNAME / AT_API_KEY missing');
if (authAdmin === unconfiguredAuthAdmin) logger.warn('Supabase admin not configured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing');

const server = createServer(createApp({ env, db, logger, redis, sms, authAdmin }));
const io = attachRealtime(server, { env, logger, redis });
server.listen(env.PORT, () => logger.info({ port: env.PORT }, 'api listening'));

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    logger.info({ sig }, 'shutting down');
    io.close();
    server.close(() => void Promise.all([db.end(), redis?.quit()]).finally(() => process.exit(0)));
  });
}
