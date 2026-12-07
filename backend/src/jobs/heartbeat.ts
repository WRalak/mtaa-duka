import type { Redis } from 'ioredis';

export const HEARTBEAT_KEY = 'mtaani:worker:heartbeat';

/**
 * Writes `{ at, release }` every `everyMs` with a TTL of three intervals. Monitoring alerts when the key is missing
 * (worker down or stuck), which a host health check on a process without an HTTP port can't see.
 */
export function startHeartbeat(redis: Redis, release: string, everyMs = 30_000): () => void {
  const beat = () =>
    redis
      .set(HEARTBEAT_KEY, JSON.stringify({ at: new Date().toISOString(), release }), 'PX', everyMs * 3)
      .catch(() => undefined);
  void beat();
  const timer = setInterval(beat, everyMs);
  timer.unref();
  return () => clearInterval(timer);
}
