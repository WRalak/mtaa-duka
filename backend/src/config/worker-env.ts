import { APP_ENVS } from '@mtaani/constants';
import { z } from 'zod';

/** Server-only worker configuration. Deliberately small: no service-role key and no payment credentials (D-17). */
export const WorkerEnv = z.object({
  APP_ENV: z.enum(APP_ENVS).default('development'),
  APP_VERSION: z.string().default('0.0.0'),
  GIT_SHA: z.string().default('local'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  LOG_LEVEL: z.string().default('info'),
  SENTRY_DSN: z.string().url().optional(),
});
export type WorkerEnv = z.infer<typeof WorkerEnv>;
