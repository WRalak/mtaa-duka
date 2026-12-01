import { createClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client for server-only tasks (Auth admin: invites, MFA resets, signing out sessions;
 * Storage signed URLs). Never sent to a client. Used from Slice A onwards.
 */
export function createSupabaseAdmin(url: string, serviceRoleKey: string) {
  return createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
