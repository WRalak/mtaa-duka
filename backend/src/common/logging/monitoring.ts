import * as Sentry from '@sentry/node';
import type { Env } from '../../config/env';
import { releaseOf } from '../../config/env';
import { maskDeep, maskPhones } from './logger';

let enabled = false;

/**
 * Error tracking (Sentry, EU region). Off when SENTRY_DSN is empty (local, CI, tests).
 * No personal data: request bodies, cookies, headers and user details are dropped; phone numbers are masked.
 */
export function initMonitoring(env: Env, service: string): void {
  if (!env.SENTRY_DSN) return;
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.APP_ENV,
    release: `${service}@${releaseOf(env)}`,
    // Collect nothing personal: no user fields, cookies, headers, bodies or query strings.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
    },
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
    initialScope: { tags: { service } },
    beforeSend(event) {
      if (event.request) event.request = { method: event.request.method, url: event.request.url?.split('?')[0] };
      delete event.user;
      if (event.message) event.message = maskPhones(event.message);
      for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = maskPhones(ex.value);
      if (event.extra) event.extra = maskDeep(event.extra) as Record<string, unknown>;
      return event;
    },
  });
  enabled = true;
}

export function captureError(err: unknown, context: { requestId?: string } = {}): void {
  if (!enabled) return;
  Sentry.withScope((scope) => {
    if (context.requestId) scope.setTag('request_id', context.requestId);
    Sentry.captureException(err);
  });
}

export async function flushMonitoring(timeoutMs = 2000): Promise<void> {
  if (enabled) await Sentry.flush(timeoutMs);
}
