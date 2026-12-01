import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type MtaaniSupabase = SupabaseClient<Database>;

/**
 * Supabase client for the apps: authentication, and RLS-protected reads of the caller's own rows
 * (and later Realtime order topics). Business writes always go through the API (D-14).
 * Pass a storage adapter on mobile (e.g. SecureStore) so sessions persist.
 */
export function createSupabaseClient(url: string, anonKey: string, storage?: { getItem(k: string): Promise<string | null> | string | null; setItem(k: string, v: string): Promise<void> | void; removeItem(k: string): Promise<void> | void }): MtaaniSupabase {
  return createClient<Database>(url, anonKey, {
    auth: { persistSession: Boolean(storage), autoRefreshToken: true, detectSessionInUrl: false, ...(storage ? { storage } : {}) },
  });
}
export type { Session } from '@supabase/supabase-js';
