import { AppError } from '../../common/errors';

/**
 * Outbound HTTP policy for every third-party call the API and worker make (SMS, Supabase Auth admin, and later
 * payments). Wraps `fetch` with:
 *
 *  - a timeout on every attempt, so a slow provider can't hold a request or a job open;
 *  - retries with full jitter, ONLY where repeating the request can't do something twice: idempotent methods
 *    (GET, HEAD, OPTIONS, PUT, DELETE), or a 429 answer (the provider refused the request before acting on it).
 *    A POST that timed out or failed is never retried: the SMS may have gone, the invite may have been sent;
 *  - a circuit breaker per provider: after `failureThreshold` consecutive failures, calls fail fast with
 *    SERVICE_UNAVAILABLE for `openMs`, then one trial call decides whether it closes again.
 *
 * Money-moving calls (M-Pesa) must also carry the provider's idempotency key; this module does not make them safe
 * to repeat on its own.
 */
export interface HttpPolicy {
  /** Provider name used in errors and logs, e.g. "africastalking". */
  name: string;
  timeoutMs?: number;
  /** Extra attempts after the first, for requests that are safe to repeat. */
  retries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  failureThreshold?: number;
  openMs?: number;
}

/** Test seams: the clock, randomness and sleep. */
export interface HttpRuntime {
  fetch: typeof fetch;
  now: () => number;
  random: () => number;
  sleep: (ms: number) => Promise<void>;
}

const IDEMPOTENT = new Set(['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']);
const RETRYABLE_STATUS = new Set([408, 429, 502, 503, 504]);

export const DEFAULT_POLICY = {
  timeoutMs: 10_000,
  retries: 2,
  baseDelayMs: 200,
  maxDelayMs: 2_000,
  failureThreshold: 5,
  openMs: 30_000,
} as const;

/** Full-jitter backoff: a random delay in [0, min(max, base·2^attempt)). */
export function backoffDelay(attempt: number, baseMs: number, maxMs: number, random: () => number): number {
  return Math.floor(random() * Math.min(maxMs, baseMs * 2 ** attempt));
}

/** Seconds or HTTP-date Retry-After, capped; undefined when absent or unreadable. */
export function retryAfterMs(header: string | null, now: number, maxMs: number): number | undefined {
  if (!header) return undefined;
  const secs = Number(header);
  const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(header) - now;
  return Number.isFinite(ms) ? Math.min(Math.max(0, ms), maxMs) : undefined;
}

class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;
  private trialInFlight = false;

  constructor(private readonly threshold: number, private readonly openMs: number, private readonly now: () => number) {}

  /** Whether a call may go out now; in half-open state only one trial call is let through. */
  allow(): boolean {
    if (this.failures < this.threshold) return true;
    if (this.now() < this.openUntil || this.trialInFlight) return false;
    this.trialInFlight = true;
    return true;
  }

  success(): void {
    this.failures = 0;
    this.trialInFlight = false;
  }

  failure(): void {
    this.failures += 1;
    this.trialInFlight = false;
    if (this.failures >= this.threshold) this.openUntil = this.now() + this.openMs;
  }
}

function methodOf(input: Parameters<typeof fetch>[0], init?: RequestInit): string {
  return (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
}

/** A `fetch` with the policy applied. Keep one per provider so each has its own circuit breaker. */
export function createPolicyFetch(policy: HttpPolicy, runtime: Partial<HttpRuntime> = {}): typeof fetch {
  const p = { ...DEFAULT_POLICY, ...policy };
  const rt: HttpRuntime = {
    fetch: runtime.fetch ?? fetch,
    now: runtime.now ?? Date.now,
    random: runtime.random ?? Math.random,
    sleep: runtime.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms))),
  };
  const breaker = new CircuitBreaker(p.failureThreshold, p.openMs, rt.now);
  const unavailable = (reason: string, extra: Record<string, unknown> = {}) =>
    new AppError('SERVICE_UNAVAILABLE', 'A service we depend on is not responding. Please try again shortly.', {
      provider: p.name,
      reason,
      ...extra,
    });

  const policyFetch = async (input: Parameters<typeof fetch>[0], init?: RequestInit): Promise<Response> => {
    const safeToRepeat = IDEMPOTENT.has(methodOf(input, init));
    for (let attempt = 0; ; attempt++) {
      if (!breaker.allow()) throw unavailable('circuit_open');

      const signal = init?.signal
        ? AbortSignal.any([init.signal, AbortSignal.timeout(p.timeoutMs)])
        : AbortSignal.timeout(p.timeoutMs);
      let res: Response;
      try {
        res = await rt.fetch(input, { ...init, signal });
      } catch (err) {
        if (init?.signal?.aborted) throw err; // the caller cancelled: not the provider's failure
        breaker.failure();
        const timedOut = err instanceof DOMException && err.name === 'TimeoutError';
        if (safeToRepeat && attempt < p.retries) {
          await rt.sleep(backoffDelay(attempt, p.baseDelayMs, p.maxDelayMs, rt.random));
          continue;
        }
        throw unavailable(timedOut ? 'timeout' : 'network', { attempts: attempt + 1 });
      }

      if (res.status >= 500 || res.status === 429) breaker.failure();
      else breaker.success();

      const repeatable = res.status === 429 || (safeToRepeat && RETRYABLE_STATUS.has(res.status));
      if (!repeatable || attempt >= p.retries) return res;

      await res.body?.cancel().catch(() => undefined);
      const wait = retryAfterMs(res.headers.get('retry-after'), rt.now(), p.maxDelayMs)
        ?? backoffDelay(attempt, p.baseDelayMs, p.maxDelayMs, rt.random);
      await rt.sleep(wait);
    }
  };
  return policyFetch as typeof fetch;
}
