import 'server-only';
import type { StaffRole } from '@mtaani/types';
import { redirect } from 'next/navigation';
import { supabaseServer } from './supabase/server';

export interface StaffSession {
  userId: string;
  email: string | null;
  fullName: string | null;
  staffRole: StaffRole;
  accessToken: string;
}

/**
 * Every dashboard page: a signed-in, ACTIVE staff member with a verified authenticator (AAL2, D-14).
 * Invited staff who haven't finished set-up are sent back to it.
 */
export async function requireStaffSession(): Promise<StaffSession> {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims as Record<string, unknown> | undefined;
  if (!claims?.sub) redirect('/login');
  const meta = (claims.app_metadata ?? {}) as { staff_role?: StaffRole | null };
  if (claims.aal !== 'aal2') {
    const { data: f } = await supabase.auth.mfa.listFactors();
    redirect(f?.totp?.some((x) => x.status === 'verified') ? '/login?step=code' : '/invite/authenticator');
  }
  if (!meta.staff_role) redirect('/login?error=no_access');
  const { data: s } = await supabase.auth.getSession();
  const userMeta = (claims.user_metadata ?? {}) as { full_name?: string };
  return {
    userId: String(claims.sub),
    email: typeof claims.email === 'string' ? claims.email : null,
    fullName: userMeta.full_name ?? null,
    staffRole: meta.staff_role,
    accessToken: s.session?.access_token ?? '',
  };
}

/** Signed in (any assurance level): for the invite and authenticator set-up pages. */
export async function requireSignedIn() {
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect('/login');
  const { data: s } = await supabase.auth.getSession();
  return { claims: data.claims as Record<string, unknown>, accessToken: s.session?.access_token ?? '' };
}
