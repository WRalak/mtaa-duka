import { AppRole, StaffRole } from '@mtaani/schemas';
import type { RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { Env } from '../env';
import { AppError } from '../lib/errors';

/**
 * Verifies the Supabase access token. Role claims are added by the custom access-token hook (Slice A):
 * `app_metadata.app_roles`, `app_metadata.staff_role`. `aal` comes from Supabase MFA.
 */
export function authenticate(env: Env): RequestHandler {
  const secret = env.SUPABASE_JWT_SECRET ? new TextEncoder().encode(env.SUPABASE_JWT_SECRET) : null;
  const jwks = env.SUPABASE_JWKS_URL ? createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL)) : null;
  return async (req, _res, next) => {
    const header = req.header('authorization');
    if (!header?.startsWith('Bearer ')) return next(new AppError('UNAUTHENTICATED'));
    const token = header.slice(7);
    let payload: JWTPayload;
    try {
      const opts = {
        audience: 'authenticated',
        ...(env.SUPABASE_JWT_ISSUER ? { issuer: env.SUPABASE_JWT_ISSUER } : {}),
      };
      payload = secret
        ? (await jwtVerify(token, secret, opts)).payload
        : (await jwtVerify(token, jwks!, opts)).payload;
    } catch {
      return next(new AppError('UNAUTHENTICATED'));
    }
    if (!payload.sub) return next(new AppError('UNAUTHENTICATED'));
    const meta = (payload.app_metadata ?? {}) as Record<string, unknown>;
    const roles = AppRole.array().safeParse(meta.app_roles ?? []);
    const staff = StaffRole.nullable().safeParse(meta.staff_role ?? null);
    const aal = payload.aal === 'aal2' ? 'aal2' : payload.aal === 'aal1' ? 'aal1' : null;
    req.auth = {
      userId: payload.sub,
      appRoles: roles.success ? roles.data : [],
      staffRole: staff.success ? staff.data : null,
      aal,
      claims: payload as Record<string, unknown>,
    };
    next();
  };
}

/** Staff-only routes: staff role present AND multi-factor (AAL2) session, per decision D-14. */
export function requireStaff(roles?: readonly StaffRole[]): RequestHandler {
  return (req, _res, next) => {
    const a = req.auth;
    if (!a) return next(new AppError('UNAUTHENTICATED'));
    if (!a.staffRole || !a.appRoles.includes('staff')) return next(new AppError('FORBIDDEN'));
    if (a.aal !== 'aal2') return next(new AppError('MFA_REQUIRED'));
    if (roles && !roles.includes(a.staffRole)) return next(new AppError('FORBIDDEN'));
    next();
  };
}
