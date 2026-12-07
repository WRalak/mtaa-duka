import { Router } from 'express';
import type { AppDeps } from '../../config/deps';
import { rateLimit } from '../../common/security/rate-limit';
import { usersController } from './users.controller';

export function usersRoutes(deps: AppDeps): Router {
  const c = usersController(deps);
  const r = Router();
  r.get('/', c.me);
  r.patch('/', c.update);
  r.post('/register', c.register);
  r.post('/consents', c.consent);
  // Phone changes are sensitive: a few per hour per user.
  const phoneLimit = rateLimit({ name: 'phone-change', points: 5, durationSec: 3600, redis: deps.redis, key: 'user' });
  r.post('/phone-change/check', phoneLimit, c.phoneCheck);
  r.post('/phone-change/complete', phoneLimit, c.phoneComplete);
  return r;
}
