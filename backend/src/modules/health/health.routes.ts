import { Router } from 'express';
import type { Redis } from 'ioredis';
import type { Db } from '../../database/db';

export interface HealthInfo {
  version: string;
  sha: string;
  env: string;
  /** True once SIGTERM is received: readiness fails so the host stops routing new traffic here. */
  draining: () => boolean;
}

/**
 * `/health/live` — process is up (host liveness check; never touches dependencies).
 * `/health/ready` — database and Redis answer and the process isn't draining (deploy gate and load-balancer check).
 */
export function healthRoutes(db: Db, redis: Redis | undefined, info: HealthInfo): Router {
  const r = Router();
  const about = { version: info.version, sha: info.sha, env: info.env };
  r.get('/live', (_req, res) => res.json({ status: 'ok', checks: {}, ...about }));
  r.get('/ready', async (_req, res) => {
    const checks: Record<string, 'ok' | 'fail'> = {};
    try {
      await db.query('select 1');
      checks.database = 'ok';
    } catch {
      checks.database = 'fail';
    }
    if (redis) {
      try {
        await redis.ping();
        checks.redis = 'ok';
      } catch {
        checks.redis = 'fail';
      }
    }
    if (info.draining()) checks.accepting_traffic = 'fail';
    const ok = Object.values(checks).every((v) => v === 'ok');
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', checks, ...about });
  });
  return r;
}
