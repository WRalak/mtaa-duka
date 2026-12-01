import { Redis } from 'ioredis';

/** Shared Redis connection (rate limits now; queues and rider GEO in later slices). */
export function createRedis(url: string): Redis {
  return new Redis(url, { maxRetriesPerRequest: 2, enableReadyCheck: true });
}
