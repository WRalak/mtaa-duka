import type { Metadata } from 'next';
import { RuntimeConfig } from '@/components/RuntimeConfig';
import { supabaseAnonKey, supabaseUrl } from '@/utils/env';
import './globals.css';

export const metadata: Metadata = { title: 'Mtaani Ops', robots: { index: false, follow: false } };

/** Rendered per request: configuration comes from the server's environment at runtime, and every page carries a CSP nonce. */
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RuntimeConfig config={{ supabaseUrl: supabaseUrl(), supabaseAnonKey: supabaseAnonKey() }}>{children}</RuntimeConfig>
      </body>
    </html>
  );
}
