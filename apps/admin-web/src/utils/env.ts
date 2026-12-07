import { parseAppEnv } from '@mtaani/constants';

/**
 * Admin configuration is read on the SERVER at runtime (no NEXT_PUBLIC_* values are inlined at build), so one image is
 * built once and promoted from staging to production. Values are read lazily so `next build` needs no secrets.
 */
function need(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set (see apps/admin-web/.env.example)`);
  return value;
}
export const supabaseUrl = () => need('SUPABASE_URL', process.env.SUPABASE_URL);
/** The anon key is public by design (RLS protects data), but it is still delivered at runtime per environment. */
export const supabaseAnonKey = () => need('SUPABASE_ANON_KEY', process.env.SUPABASE_ANON_KEY);
/** Server-to-server address of the API. Never sent to the browser. */
export const apiUrl = () => need('API_URL', process.env.API_URL);
export const appEnv = () => parseAppEnv(process.env.APP_ENV);
export const appVersion = () => process.env.APP_VERSION ?? '0.0.0';
export const gitSha = () => process.env.GIT_SHA ?? 'local';
