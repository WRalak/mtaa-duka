'use client';
import { createBrowserClient } from '@supabase/ssr';

export interface BrowserConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

let config: BrowserConfig | null = null;

/** Called by <RuntimeConfig> in the root layout with values the server read at request time. */
export function setBrowserConfig(c: BrowserConfig) {
  config = c;
}

/** Browser Supabase client for the sign-in, invite and authenticator flows. Session lives in cookies. */
export function supabaseBrowser() {
  if (!config) throw new Error('Supabase browser config missing: <RuntimeConfig> must wrap the app');
  return createBrowserClient(config.supabaseUrl, config.supabaseAnonKey);
}
