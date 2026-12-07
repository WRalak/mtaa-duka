import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';

export type { paths } from './schema';

export interface ClientOptions {
  baseUrl: string;
  /** Returns the current Supabase access token (refreshed by the Supabase client). */
  getAccessToken: () => Promise<string | null>;
  /** Mobile apps only: `X-Client` value, e.g. `customer/1.2.0 (34) android` (API version gate, logs). */
  clientHeader?: string;
}

/** Typed client generated from apps/api/openapi/openapi.json. Regenerate with `npm run openapi`. */
export function createMtaaniClient({ baseUrl, getAccessToken, clientHeader }: ClientOptions) {
  const client = createClient<paths>({ baseUrl });
  const auth: Middleware = {
    async onRequest({ request }) {
      const t = await getAccessToken();
      if (t) request.headers.set('authorization', `Bearer ${t}`);
      if (clientHeader) request.headers.set('x-client', clientHeader);
      return request;
    },
  };
  client.use(auth);
  return client;
}

/** New idempotency key for a money, claim or payout action. Generate once per user intent and reuse on retry. */
export function newIdempotencyKey(): string {
  return (globalThis as unknown as { crypto: { randomUUID(): string } }).crypto.randomUUID();
}
