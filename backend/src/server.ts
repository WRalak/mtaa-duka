import { createServer } from 'node:http';
import { createApp } from './app';
import { loadEnv, releaseOf } from './config/env';
import { createPool } from './database/db';
import { createLogger } from './common/logging/logger';
import { flushMonitoring, initMonitoring } from './common/logging/monitoring';
import { createRedis } from './database/redis';
import { AfricasTalkingSms, UnconfiguredSms } from './integrations/sms';
import { createAuthAdmin, unconfiguredAuthAdmin } from './integrations/supabase/auth-admin';
import { attachRealtime } from './realtime';
import { startScheduler } from './scheduler';
import { missingRateVars } from './modules/reporting/rates';

const env = loadEnv();
initMonitoring(env, 'mtaani-api');
const logger = createLogger(env.LOG_LEVEL);
const db = createPool(env.DATABASE_URL);
const redis = env.REDIS_URL ? createRedis(env.REDIS_URL, logger) : undefined;
const redisSubscriber = env.REDIS_URL ? createRedis(env.REDIS_URL, logger, { subscriber: true }) : undefined;

const sms = env.AT_USERNAME && env.AT_API_KEY
  ? new AfricasTalkingSms({ username: env.AT_USERNAME, apiKey: env.AT_API_KEY, senderId: env.AT_SENDER_ID })
  : new UnconfiguredSms();
const authAdmin = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY ? createAuthAdmin(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY) : unconfiguredAuthAdmin;
if (sms instanceof UnconfiguredSms) logger.warn('SMS not configured: AT_USERNAME / AT_API_KEY missing');
if (authAdmin === unconfiguredAuthAdmin) logger.warn('Supabase admin not configured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing');
// Names only, never values: contribution margins that need these are reported as incomplete (M-1a).
const missingRates = missingRateVars(env.costRates);
if (missingRates.length > 0) logger.warn({ missing: missingRates }, 'contribution-margin rates not set; margins needing them are incomplete');

let draining = false;
const server = createServer(createApp({ env, db, logger, redis, sms, authAdmin }, { draining: () => draining }));
const io = attachRealtime(server, { env, logger, redis, redisSubscriber });
const stopScheduler = startScheduler({ env, db, logger, redis, sms, authAdmin }, env.SCHEDULER_INTERVAL_MINUTES);
server.listen(env.PORT, () => logger.info({ port: env.PORT, release: releaseOf(env), appEnv: env.APP_ENV }, 'api listening'));

/**
 * Zero-downtime shutdown: readiness turns 503 at once so the host stops sending traffic, in-flight requests finish,
 * then connections close. Forced exit after 25 s (hosts usually kill at 30 s).
 */
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => {
    if (draining) return;
    draining = true;
    logger.info({ sig }, 'shutting down');
    stopScheduler();
    setTimeout(() => process.exit(1), 25_000).unref();
    io.close();
    server.close(() =>
      void Promise.all([db.end(), redis?.quit(), redisSubscriber?.quit(), flushMonitoring()]).finally(() => process.exit(0)),
    );
  });
}
