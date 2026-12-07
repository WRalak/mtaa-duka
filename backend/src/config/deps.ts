import type { Redis } from 'ioredis';
import type { Env } from './env';
import type { SmsSender } from '../integrations/sms';
import type { Db } from '../database/db';
import type { Logger } from '../common/logging/logger';
import type { AuthAdmin } from '../integrations/supabase/auth-admin';

/** Everything a module may need. External services are ports so tests can supply doubles. */
export interface AppDeps {
  env: Env;
  db: Db;
  logger: Logger;
  redis?: Redis;
  sms: SmsSender;
  authAdmin: AuthAdmin;
}
