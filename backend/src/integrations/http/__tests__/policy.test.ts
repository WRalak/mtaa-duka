import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../../../common/errors';
import { backoffDelay, createPolicyFetch, retryAfterMs } from '..';

function harness(responses: (Response | Error)[], opts: { now?: () => number } = {}) {
  const calls: { url: string; method: string }[] = [];
  const sleeps: number[] = [];
  const fetchImpl = vi.fn(async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    calls.push({ url: String(input), method: init?.method ?? 'GET' });
    const next = responses.shift();
    if (!next) throw new Error('no more responses');
    if (next instanceof Error) throw next;
    return next;
  }) as unknown as typeof fetch;
  const rt = { fetch: fetchImpl, random: () => 0.5, sleep: async (ms: number) => { sleeps.push(ms); }, now: opts.now ?? (() => 0) };
  return { calls, sleeps, rt };
}

const ok = () => new Response('{}', { status: 200 });
const status = (s: number, headers?: Record<string, string>) => new Response('', { status: s, headers });

describe('outbound HTTP policy', () => {
  it('retries an idempotent request on 503 with jittered backoff', async () => {
    const h = harness([status(503), status(503), ok()]);
    const f = createPolicyFetch({ name: 't', retries: 2, baseDelayMs: 100 }, h.rt);
    const res = await f('https://x.test/a', { method: 'GET' });
    expect(res.status).toBe(200);
    expect(h.calls).toHaveLength(3);
    expect(h.sleeps).toEqual([50, 100]); // 0.5 × 100·2^0, 0.5 × 100·2^1
  });

  it('never repeats a POST that failed or timed out: it may already have taken effect', async () => {
    const h = harness([new TypeError('socket hang up')]);
    const f = createPolicyFetch({ name: 'sms' }, h.rt);
    await expect(f('https://x.test/send', { method: 'POST' })).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(h.calls).toHaveLength(1);

    const h2 = harness([status(503)]);
    const res = await createPolicyFetch({ name: 'sms' }, h2.rt)('https://x.test/send', { method: 'POST' });
    expect(res.status).toBe(503);
    expect(h2.calls).toHaveLength(1);
  });

  it('repeats a POST refused with 429, honouring Retry-After', async () => {
    const h = harness([status(429, { 'retry-after': '1' }), ok()]);
    const f = createPolicyFetch({ name: 't', maxDelayMs: 5000 }, h.rt);
    expect((await f('https://x.test/send', { method: 'POST' })).status).toBe(200);
    expect(h.sleeps).toEqual([1000]);
  });

  it('does not retry client errors', async () => {
    const h = harness([status(400)]);
    expect((await createPolicyFetch({ name: 't' }, h.rt)('https://x.test/a')).status).toBe(400);
    expect(h.calls).toHaveLength(1);
  });

  it('times out a hung provider', async () => {
    const hang = vi.fn((_: unknown, init?: RequestInit) => new Promise<Response>((_r, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
    })) as unknown as typeof fetch;
    const f = createPolicyFetch({ name: 't', timeoutMs: 20, retries: 0 }, { fetch: hang });
    const err = await f('https://x.test/a').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).details).toMatchObject({ provider: 't', reason: 'timeout' });
  });

  it('lets a caller cancel without counting it against the provider', async () => {
    const ac = new AbortController();
    const h = harness([new DOMException('aborted', 'AbortError')]);
    ac.abort();
    await expect(createPolicyFetch({ name: 't' }, h.rt)('https://x.test/a', { signal: ac.signal })).rejects.toThrow('aborted');
  });

  it('opens the circuit after repeated failures, fails fast, then closes after a good trial call', async () => {
    let t = 0;
    const h = harness([status(500), status(500), ok(), ok()], { now: () => t });
    const f = createPolicyFetch({ name: 't', retries: 0, failureThreshold: 2, openMs: 1000 }, h.rt);
    await f('https://x.test/a');
    await f('https://x.test/a');
    await expect(f('https://x.test/a')).rejects.toMatchObject({ details: { reason: 'circuit_open' } });
    expect(h.calls).toHaveLength(2);
    t = 1001;
    expect((await f('https://x.test/a')).status).toBe(200); // trial
    expect((await f('https://x.test/a')).status).toBe(200); // closed again
    expect(h.calls).toHaveLength(4);
  });

  it('computes bounded delays', () => {
    expect(backoffDelay(10, 200, 2000, () => 0.999)).toBeLessThan(2000);
    expect(retryAfterMs('120', 0, 2000)).toBe(2000);
    expect(retryAfterMs('soon', 0, 2000)).toBeUndefined();
    expect(retryAfterMs(new Date(5000).toUTCString(), 0, 10_000)).toBe(5000);
  });
});
