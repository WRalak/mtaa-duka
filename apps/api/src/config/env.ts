import { z } from 'zod';

const Env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url().optional(),
    /** Supabase projects sign JWTs either with a shared secret (HS256) or asymmetric keys (JWKS). One is required. */
    SUPABASE_JWT_SECRET: z.string().min(32).optional(),
    SUPABASE_JWKS_URL: z.string().url().optional(),
    SUPABASE_JWT_ISSUER: z.string().optional(),
    CORS_ORIGINS: z.string().default(''),
    /** Server-only Supabase admin access (Auth admin, Storage). Required from Slice A. */
    SUPABASE_URL: z.string().url().optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
    /** Where staff land from invite and reset emails (A23, A25). */
    ADMIN_URL: z.string().url().default('http://localhost:3000'),
    /** Africa's Talking (D-9). Without these, SMS sends fail with SERVICE_UNAVAILABLE. */
    AT_USERNAME: z.string().optional(),
    AT_API_KEY: z.string().optional(),
    AT_SENDER_ID: z.string().optional(),
  })
  .refine((e) => e.SUPABASE_JWT_SECRET || e.SUPABASE_JWKS_URL, {
    message: 'Set SUPABASE_JWT_SECRET or SUPABASE_JWKS_URL',
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.REDIS_URL, {
    message: 'REDIS_URL is required in production (rate limits)',
  });

export type Env = z.infer<typeof Env>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = Env.safeParse(source);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'env'}: ${i.message}`).join('; ')}`,
    );
  }
  return parsed.data;
}
