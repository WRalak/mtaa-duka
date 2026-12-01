import type { Redis } from 'ioredis';
import type { Env } from '../config/env';
import type { SmsSender } from '../integrations/sms';
import type { Db } from './db';
import type { Logger } from './logger';
import type { AuthAdmin } from './supabase-admin';

/** Everything a module may need. External services are ports so tests can supply doubles. */
export interface AppDeps {
  env: Env;
  db: Db;
  logger: Logger;
  redis?: Redis;
  sms: SmsSender;
  authAdmin: AuthAdmin;
}
