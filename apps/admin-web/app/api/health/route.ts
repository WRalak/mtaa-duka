import { apiUrl, appEnv, appVersion, gitSha } from '@/utils/env';

export const dynamic = 'force-dynamic';

/** Deploy gate and uptime check: the admin is up and can reach the API from its server. No session needed. */
export async function GET() {
  const api: 'ok' | 'fail' = await fetch(`${apiUrl()}/health/live`, { signal: AbortSignal.timeout(2000), cache: 'no-store' })
    .then((res) => (res.ok ? 'ok' : 'fail'))
    .catch(() => 'fail');
  return Response.json(
    { status: api === 'ok' ? 'ok' : 'degraded', checks: { api }, version: appVersion(), sha: gitSha(), env: appEnv() },
    { status: api === 'ok' ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  );
}
