import { APP_ENVS } from '@mtaani/constants';
import { z } from 'zod';
import { parseCostRates, RateConfigError } from '../modules/reporting/rates';

const optional = z.string().min(1).optional();

/**
 * Server-only configuration. Every value comes from the host's secret store (docs/development/ENVIRONMENT_VARIABLES.md);
 * none of it may reach a mobile or browser bundle. The API refuses to start when a value is missing or malformed.
 */
const Env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Deployment environment (separate from NODE_ENV: staging also runs with NODE_ENV=production). */
    APP_ENV: z.enum(APP_ENVS).default('development'),
    /** Set by the image build: package version and git commit. Reported in /health/live and X-Mtaani-Version. */
    APP_VERSION: z.string().default('0.0.0'),
    GIT_SHA: z.string().default('local'),
    PORT: z.coerce.number().int().default(4000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().url().optional(),
    /** Supabase projects sign JWTs either with a shared secret (HS256) or asymmetric keys (JWKS). One is required. */
    SUPABASE_JWT_SECRET: z.string().min(32).optional(),
    SUPABASE_JWKS_URL: z.string().url().optional(),
    SUPABASE_JWT_ISSUER: z.string().optional(),
    /** Browser origins allowed by CORS. Empty in staging/production: the admin calls the API from its server. */
    CORS_ORIGINS: z.string().default(''),
    /** Server-only Supabase admin access (Auth admin, Storage). */
    SUPABASE_URL: z.string().url().optional(),
    SUPABASE_SERVICE_ROLE_KEY: optional,
    /** Where staff land from invite and reset emails (A23, A25). */
    ADMIN_URL: z.string().url().default('http://localhost:3000'),
    /** Africa's Talking (D-9). Without these, SMS sends fail with SERVICE_UNAVAILABLE. */
    AT_USERNAME: optional,
    AT_API_KEY: optional,
    AT_SENDER_ID: optional,
    /** Daraja (D-10). Used from slice D; sandbox until the D-17 gate, whatever is set here (payments.mode decides). */
    MPESA_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
    MPESA_CONSUMER_KEY: optional,
    MPESA_CONSUMER_SECRET: optional,
    MPESA_PASSKEY: optional,
    MPESA_SHORTCODE: optional,
    MPESA_B2C_SHORTCODE: optional,
    MPESA_B2C_INITIATOR_NAME: optional,
    MPESA_B2C_SECURITY_CREDENTIAL: optional,
    MPESA_CALLBACK_BASE_URL: z.string().url().optional(),
    /** Google Maps (D-11), used from slice C through the MapsProvider port. */
    GOOGLE_MAPS_API_KEY: optional,
    /** Error tracking (Sentry, EU region). Off when empty. */
    SENTRY_DSN: z.string().url().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),
    /** Legal texts (B-18). Unset = shown as "pending confirmation" in the draft Terms and Privacy Policy, never guessed. */
    LEGAL_ENTITY_NAME: optional,
    SUPPORT_CONTACT: optional,
    DATA_PROTECTION_CONTACT: optional,
    /** Minutes between runs of the API's scheduled tasks (account deletions, waitlist SMS). 0 turns them off. */
    SCHEDULER_INTERVAL_MINUTES: z.coerce.number().int().min(0).max(1440).default(10),
    /** Swagger UI at /docs and the contract at /openapi.json. Defaults to on outside production. */
    API_DOCS_ENABLED: z.enum(['true', 'false']).optional(),
    /**
     * Contribution-margin cost rates (M-1a): supplied per environment by the owner, never hardcoded or set in admin.
     * Optional: when a rate is missing, margins that need it are reported as incomplete, naming the variable.
     * Format and examples: docs/development/ENVIRONMENT_VARIABLES.md. Server-only; never sent to clients or logs.
     */
    CM_MPESA_COLLECTION_FEES: optional,
    CM_MPESA_PAYOUT_FEES: optional,
    CM_SMS_UNIT_COST: optional,
    CM_OTHER_PROVIDER_FEES_PER_ORDER: optional,
    CM_RATES_SOURCE: optional,
    CM_RATES_EFFECTIVE_FROM: optional,
    CM_RATES_STATUS: z.enum(['provisional', 'verified']).optional(),
  })
  .refine((e) => e.SUPABASE_JWT_SECRET || e.SUPABASE_JWKS_URL, {
    message: 'Set SUPABASE_JWT_SECRET or SUPABASE_JWKS_URL',
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.REDIS_URL, {
    message: 'REDIS_URL is required in production (rate limits)',
  })
  .refine((e) => e.APP_ENV !== 'production' || e.MPESA_ENV === 'sandbox' || e.MPESA_CALLBACK_BASE_URL?.startsWith('https://'), {
    message: 'MPESA_CALLBACK_BASE_URL must be https when MPESA_ENV=production',
  })
  .refine((e) => e.APP_ENV !== 'production' || !/localhost|127\.0\.0\.1/.test(e.CORS_ORIGINS + e.ADMIN_URL), {
    message: 'production must not point at localhost (CORS_ORIGINS, ADMIN_URL)',
  })
  .transform((e, ctx) => {
    let costRates;
    try {
      costRates = parseCostRates(e);
    } catch (err) {
      // The message names the variable and the expected format, never the value.
      ctx.addIssue({ code: 'custom', message: err instanceof RateConfigError ? err.message : 'invalid CM_ rate configuration' });
      return z.NEVER;
    }
    return { ...e, costRates, apiDocsEnabled: e.API_DOCS_ENABLED ? e.API_DOCS_ENABLED === 'true' : e.APP_ENV !== 'production' };
  });

export type Env = z.infer<typeof Env>;

/** `KEY=` in an env file means "not set", as in the .env.example templates. */
export const withoutBlanks = (source: NodeJS.ProcessEnv) =>
  Object.fromEntries(Object.entries(source).filter(([, v]) => v !== undefined && v.trim() !== ''));

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = Env.safeParse(withoutBlanks(source));
  if (!parsed.success) {
    throw new Error(
      `Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.') || 'env'}: ${i.message}`).join('; ')}`,
    );
  }
  return parsed.data;
}

/** `1.2.0+abc1234`: what this process is running. */
export const releaseOf = (env: Pick<Env, 'APP_VERSION' | 'GIT_SHA'>) => `${env.APP_VERSION}+${env.GIT_SHA.slice(0, 12)}`;
