import type { ClientApp } from '@mtaani/types';

/**
 * Fixed technical values shared by the API, admin and mobile apps. Nothing here is a business rule:
 * pilot values (fees, timeouts, limits) live in `config_values` and change through maker-checker.
 */

/** Path prefix of the current API version. Additive changes only within a version (docs/api/API_DOCUMENTATION.md). */
export const API_VERSION_PREFIX = '/v1';

/** HTTP header names (lower case, as Node exposes them). */
export const HEADERS = {
  requestId: 'x-request-id',
  idempotencyKey: 'idempotency-key',
  /** Sent by mobile apps: `<app>/<version> (<build>) <platform>`, e.g. `customer/1.2.0 (34) android`. */
  client: 'x-client',
  /** Sent by the API and admin on every response: `<version>+<git sha>`. */
  serverVersion: 'x-mtaani-version',
} as const;

/** Deployment environments. Each has its own Supabase project, hosts, secrets and store track. */
export const APP_ENVS = ['development', 'staging', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export function parseAppEnv(value: string | undefined): AppEnv {
  return (APP_ENVS as readonly string[]).includes(value ?? '') ? (value as AppEnv) : 'development';
}

/** Store identities of the three mobile apps. Staging builds add `.staging` so both install side by side. */
export const CLIENT_APP_INFO: Record<ClientApp, { name: string; slug: string; androidPackage: string; iosBundleId: string; scheme: string }> = {
  customer: { name: 'Mtaani', slug: 'mtaani-customer', androidPackage: 'ke.mtaani.customer', iosBundleId: 'ke.mtaani.customer', scheme: 'mtaani' },
  shop: { name: 'Mtaani Duka', slug: 'mtaani-duka', androidPackage: 'ke.mtaani.duka', iosBundleId: 'ke.mtaani.duka', scheme: 'mtaaniduka' },
  rider: { name: 'Mtaani Rider', slug: 'mtaani-rider', androidPackage: 'ke.mtaani.rider', iosBundleId: 'ke.mtaani.rider', scheme: 'mtaanirider' },
};

/** Owner decision B-14 (2026-12-07): account deletion waits 30 days and can be cancelled until then. */
export const ACCOUNT_DELETION_GRACE_DAYS = 30;

/** Business time zone and currency (D-3: whole Kenyan shillings). */
export const TIME_ZONE = 'Africa/Nairobi';
export const CURRENCY = 'KES';
