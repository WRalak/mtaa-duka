'use client';
import { setBrowserConfig, type BrowserConfig } from '@/services/supabase/client';

/** Hands the browser the per-environment public values the server read at request time (see src/utils/env.ts). */
export function RuntimeConfig({ config, children }: { config: BrowserConfig; children: React.ReactNode }) {
  setBrowserConfig(config);
  return <>{children}</>;
}
