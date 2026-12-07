import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseAnonKey, supabaseUrl } from '@/utils/env';

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        // Server Components can't write cookies; proxy.ts refreshes them instead.
        try {
          for (const c of all) store.set(c.name, c.value, c.options);
        } catch {
          /* read-only context */
        }
      },
    },
  });
}
