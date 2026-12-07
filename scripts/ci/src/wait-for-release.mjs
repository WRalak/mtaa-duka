// Polls a health URL until it answers 200 and reports the expected git commit (or times out).
//   node wait-for-release.mjs <url> <sha> [timeoutSeconds]
import { pathToFileURL } from 'node:url';

export async function waitForRelease(url, sha, timeoutMs = 300_000, pollMs = 5_000) {
  const until = Date.now() + timeoutMs;
  let last = '';
  while (Date.now() < until) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const body = await res.json().catch(() => ({}));
      last = `${res.status} ${JSON.stringify(body)}`;
      if (res.ok && body.sha === sha) return body;
    } catch (e) {
      last = String(e);
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }
  throw new Error(`${url} did not report ${sha} within ${timeoutMs / 1000}s (last: ${last})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [url, sha, secs] = process.argv.slice(2);
  const body = await waitForRelease(url, sha, Number(secs ?? 300) * 1000);
  console.log(`${url} is serving ${body.version} (${body.sha}) in ${body.env}`);
}
