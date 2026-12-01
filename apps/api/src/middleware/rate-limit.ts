import type { RequestHandler } from 'express';
import type { Redis } from 'ioredis';
import { RateLimiterMemory, RateLimiterRedis, type RateLimiterAbstract } from 'rate-limiter-flexible';
import { AppError } from '../lib/errors';

export function rateLimit(opts: {
  name: string;
  points: number;
  durationSec: number;
  redis?: Redis;
  key?: 'ip' | 'user';
}): RequestHandler {
  const limiter: RateLimiterAbstract = opts.redis
    ? new RateLimiterRedis({
        storeClient: opts.redis,
        keyPrefix: `rl:${opts.name}`,
        points: opts.points,
        duration: opts.durationSec,
      })
    : new RateLimiterMemory({
        keyPrefix: `rl:${opts.name}`,
        points: opts.points,
        duration: opts.durationSec,
      });
  return async (req, res, next) => {
    const key = opts.key === 'user' && req.auth ? `u:${req.auth.userId}` : `ip:${req.ip}`;
    try {
      await limiter.consume(key);
      next();
    } catch (r) {
      if (r instanceof Error) return next(r);
      const ms = (r as { msBeforeNext?: number }).msBeforeNext ?? 1000;
      res.setHeader('retry-after', Math.ceil(ms / 1000));
      next(new AppError('RATE_LIMITED'));
    }
  };
}
