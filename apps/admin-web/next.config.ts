import { join } from 'node:path';
import type { NextConfig } from 'next';

/**
 * Built once as a standalone server (`.next/standalone`) and promoted between environments: nothing
 * environment-specific is read at build time (see src/utils/env.ts). Security headers here are static; the CSP is
 * per request (proxy.ts, with a nonce).
 */
const config: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: join(import.meta.dirname, '..', '..'),
  transpilePackages: ['@mtaani/constants', '@mtaani/design-system', '@mtaani/permissions', '@mtaani/shared-utils', '@mtaani/types'],
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
};
export default config;
