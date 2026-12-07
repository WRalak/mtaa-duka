import { Redis } from 'ioredis';

type WarnLogger = { warn: (obj: object, msg: string) => void };

/**
 * Shared Redis connection (rate limits now; queues and rider GEO in later slices).
 * A Redis outage must degrade the API (readiness fails, rate limits fall back), never crash it: connection errors
 * are logged, at most once a minute, and ioredis keeps reconnecting.
 */
export function createRedis(url: string, logger?: WarnLogger, options: { subscriber?: boolean } = {}): Redis {
  // Subscriber connections wait for Redis to come back instead of failing their commands.
  const redis = new Redis(url, { maxRetriesPerRequest: options.subscriber ? null : 2, enableReadyCheck: true });
  let lastLogged = 0;
  redis.on('error', (err: Error) => {
    if (Date.now() - lastLogged < 60_000) return;
    lastLogged = Date.now();
    logger?.warn({ err: err.message, subscriber: !!options.subscriber }, 'redis unavailable; retrying');
  });
  return redis;
}
