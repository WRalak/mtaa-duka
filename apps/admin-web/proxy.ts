import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC = ['/login', '/reset-password', '/auth/confirm', '/invite', '/api/health'];

/** Strict per-request Content-Security-Policy. Next.js reads the nonce from the request header and applies it to its scripts. */
function contentSecurityPolicy(nonce: string, supabaseUrl: string | undefined): string {
  const supabase = supabaseUrl ? `${supabaseUrl} ${supabaseUrl.replace(/^http/, 'ws')}` : '';
  const dev = process.env.NODE_ENV === 'development';
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${supabase}`.trim(),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}

/**
 * Runs on every page request: sets the CSP and release headers, keeps the Supabase session cookie fresh and sends
 * signed-out visitors to /login. Role and authenticator (AAL2) checks happen in the dashboard layout, next to the data.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const csp = contentSecurityPolicy(nonce, url);
  request.headers.set('x-nonce', nonce);
  request.headers.set('content-security-policy', csp);

  const finish = (res: NextResponse) => {
    res.headers.set('content-security-policy', csp);
    res.headers.set('x-mtaani-version', `${process.env.APP_VERSION ?? '0.0.0'}+${(process.env.GIT_SHA ?? 'local').slice(0, 12)}`);
    return res;
  };

  let response = NextResponse.next({ request });
  if (!url || !key) return finish(response);
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all) => {
        for (const c of all) request.cookies.set(c.name, c.value);
        response = NextResponse.next({ request });
        for (const c of all) response.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  const path = request.nextUrl.pathname;
  if (path === '/api/health') return finish(response);
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && !PUBLIC.some((p) => path === p || path.startsWith(`${p}/`))) {
    const to = request.nextUrl.clone();
    to.pathname = '/login';
    to.search = '';
    return finish(NextResponse.redirect(to));
  }
  return finish(response);
}

export const config = {
  matcher: [{ source: '/((?!_next/static|_next/image|favicon.ico).*)', missing: [{ type: 'header', key: 'next-router-prefetch' }] }],
};
