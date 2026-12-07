/**
 * Server-side error tracking for the admin (Sentry, EU region). Off when SENTRY_DSN is empty.
 * Only the Node.js server runtime reports; no request bodies, headers, cookies or user details are sent.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.SENTRY_DSN) return;
  const Sentry = await import('@sentry/node');
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.APP_ENV ?? 'development',
    release: `mtaani-admin@${process.env.APP_VERSION ?? '0.0.0'}+${(process.env.GIT_SHA ?? 'local').slice(0, 12)}`,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    initialScope: { tags: { service: 'mtaani-admin' } },
  });
}

export async function onRequestError(err: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !process.env.SENTRY_DSN) return;
  const Sentry = await import('@sentry/node');
  Sentry.withScope((scope) => {
    scope.setTag('route', request.path.split('?')[0]);
    Sentry.captureException(err);
  });
}
