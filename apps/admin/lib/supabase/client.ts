'use client';
import { createBrowserClient } from '@supabase/ssr';
import { supabaseAnonKey, supabaseUrl } from '../env';

/** Browser Supabase client for the sign-in, invite and authenticator flows. Session lives in cookies. */
export function supabaseBrowser() {
  return createBrowserClient(supabaseUrl(), supabaseAnonKey());
}
