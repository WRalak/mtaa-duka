import type { Db } from '../../database/db';
import { Router } from 'express';
import type { Redis } from 'ioredis';

export function healthRoutes(db: Db, redis?: Redis): Router {
  const r = Router();
  r.get('/live', (_req, res) => res.json({ status: 'ok', checks: {} }));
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
    const ok = Object.values(checks).every((v) => v === 'ok');
    res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', checks });
  });
  return r;
}
