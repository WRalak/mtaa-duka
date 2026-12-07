/**
 * Region benchmark for TEMPORARY, non-production Supabase projects (decision on item 5, 2026-12-01).
 * - Fake data only; never point this at a project with real data or production credentials.
 * - Run the same command from the same Kenyan network for each region.
 *
 *   npm run bench --label frankfurt --network "Safaricom 4G, Nairobi CBD" \
 *     --url https://<ref>.supabase.co --anon-key <anon> --service-key <service_role> \
 *     [--db-url postgres://...pooler...] [--api-url https://<test-api>] [--n 100]
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';
import { measure, type Summary } from './stats';

function arg(name: string, required = true): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  const v = i > -1 ? process.argv[i + 1] : undefined;
  if (required && !v) throw new Error(`--${name} is required`);
  return v;
}

const label = arg('label')!;
const network = arg('network')!;
const url = arg('url')!;
const anonKey = arg('anon-key')!;
const serviceKey = arg('service-key')!;
const dbUrl = arg('db-url', false);
const apiUrl = arg('api-url', false);
const n = Number(arg('n', false) ?? 100);

const results: Record<string, Summary> = {};
const anon = createClient(url, anonKey, { auth: { persistSession: false } });
const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

console.log(`Benchmarking ${label} from "${network}" (${n} samples per test)…`);

// 1. HTTPS round trip to the project (TLS reuse after the first request).
results.https_health = await measure(n, async () => {
  const r = await fetch(`${url}/auth/v1/health`, { headers: { apikey: anonKey } });
  if (!r.ok) throw new Error(String(r.status));
});

// 2. Database reads and writes through the Data API (what a client read path looks like).
results.db_read_20_rows = await measure(n, async () => {
  const { error } = await anon.from('bench_items').select('id,label,payload').order('id').limit(20);
  if (error) throw error;
});

// 3. Auth: sign-in with a synthetic user (rate limits apply, so fewer samples).
const email = `bench-${randomUUID()}@example.test`;
const password = `Bench-${randomUUID()}`;
const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error) throw created.error;
results.auth_sign_in = await measure(
  Math.min(n, 20),
  async () => {
    const c = createClient(url, anonKey, { auth: { persistSession: false } });
    const { error } = await c.auth.signInWithPassword({ email, password });
    if (error) throw error;
  },
  1500,
);

const signedIn = createClient(url, anonKey, { auth: { persistSession: false } });
await signedIn.auth.signInWithPassword({ email, password });
results.db_insert = await measure(n, async () => {
  const { error } = await signedIn.from('bench_writes').insert({ note: 'synthetic' });
  if (error) throw error;
});

// 4. Realtime broadcast round trip (the order-status path).
const channel = anon.channel(`bench-${randomUUID()}`, { config: { broadcast: { self: true, ack: false } } });
const waiters = new Map<string, () => void>();
channel.on('broadcast', { event: 'ping' }, ({ payload }) => waiters.get(payload.id)?.());
await new Promise<void>((res, rej) =>
  channel.subscribe((s) =>
    s === 'SUBSCRIBED' ? res() : s === 'CHANNEL_ERROR' ? rej(new Error(s)) : undefined,
  ),
);
results.realtime_broadcast_rtt = await measure(
  n,
  () =>
    new Promise<void>((res, rej) => {
      const id = randomUUID();
      const t = setTimeout(() => {
        waiters.delete(id);
        rej(new Error('timeout'));
      }, 5000);
      waiters.set(id, () => {
        clearTimeout(t);
        waiters.delete(id);
        res();
      });
      void channel.send({ type: 'broadcast', event: 'ping', payload: { id } });
    }),
);
await anon.removeChannel(channel);

// 5. Optional: direct Postgres round trip (what the API server would see if hosted near the user — it won't be).
if (dbUrl) {
  const c = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });
  await c.connect();
  results.postgres_select_1 = await measure(n, () => c.query('select 1'));
  await c.end();
}

// 6. Optional: a test deployment of the Mtaani API in the same region.
if (apiUrl) {
  results.api_health_ready = await measure(n, async () => {
    const r = await fetch(`${apiUrl}/health/ready`);
    if (!r.ok) throw new Error(String(r.status));
  });
}

await admin.auth.admin.deleteUser(created.data.user!.id);

const report = { label, network, url: new URL(url).host, samples: n, at: new Date().toISOString(), results };
mkdirSync('results', { recursive: true });
const file = `results/${label}-${report.at.replace(/[:.]/g, '-')}.json`;
writeFileSync(file, JSON.stringify(report, null, 2));
console.table(
  Object.fromEntries(
    Object.entries(results).map(([k, v]) => [
      k,
      { p50: v.p50, p95: v.p95, p99: v.p99, failures: v.failures },
    ]),
  ),
);
console.log(`Saved ${file}`);
process.exit(0);
