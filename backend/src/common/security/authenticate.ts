import { AppRole, StaffRole } from '@mtaani/validation';
import type { RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { Env } from '../../config/env';
import type { AuthContext } from './auth-context';
import { AppError } from '../errors';

type Verifier = (token: string) => Promise<JWTPayload>;
const verifiers = new WeakMap<Env, Verifier>();

function verifierFor(env: Env): Verifier {
  let v = verifiers.get(env);
  if (!v) {
    const secret = env.SUPABASE_JWT_SECRET ? new TextEncoder().encode(env.SUPABASE_JWT_SECRET) : null;
    const jwks = env.SUPABASE_JWKS_URL ? createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL)) : null;
    const opts = { audience: 'authenticated', ...(env.SUPABASE_JWT_ISSUER ? { issuer: env.SUPABASE_JWT_ISSUER } : {}) };
    v = async (token) => (secret ? (await jwtVerify(token, secret, opts)).payload : (await jwtVerify(token, jwks!, opts)).payload);
    verifiers.set(env, v);
  }
  return v;
}

/** Verifies a Supabase access token and returns the auth context, or null when invalid. */
export async function verifyAccessToken(env: Env, token: string): Promise<AuthContext | null> {
  let payload: JWTPayload;
  try {
    payload = await verifierFor(env)(token);
  } catch {
    return null;
  }
  if (!payload.sub) return null;
  const meta = (payload.app_metadata ?? {}) as Record<string, unknown>;
  const roles = AppRole.array().safeParse(meta.app_roles ?? []);
  const staff = StaffRole.nullable().safeParse(meta.staff_role ?? null);
  const aal = payload.aal === 'aal2' ? 'aal2' : payload.aal === 'aal1' ? 'aal1' : null;
  return {
    userId: payload.sub,
    appRoles: roles.success ? roles.data : [],
    staffRole: staff.success ? staff.data : null,
    aal,
    claims: payload as Record<string, unknown>,
  };
}

/**
 * Verifies the Supabase access token on every /v1 request. Role claims are added by the custom access-token hook
 * (Slice A): `app_metadata.app_roles`, `app_metadata.staff_role`. `aal` comes from Supabase MFA.
 */
export function authenticate(env: Env): RequestHandler {
  return async (req, _res, next) => {
    const header = req.header('authorization');
    if (!header?.startsWith('Bearer ')) return next(new AppError('UNAUTHENTICATED'));
    const auth = await verifyAccessToken(env, header.slice(7));
    if (!auth) return next(new AppError('UNAUTHENTICATED'));
    req.auth = auth;
    next();
  };
}
