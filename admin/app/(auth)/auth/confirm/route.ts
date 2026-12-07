import { supabaseServer } from '@/services/supabase/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Landing point for invite and password-reset emails (infrastructure/supabase/config/templates/*.html link here with a token hash).
 * Exchanges the one-time token for a session cookie, then continues to A23 or the new-password page.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const next = type === 'recovery' ? '/reset-password/new' : '/invite';
  if (tokenHash && (type === 'invite' || type === 'recovery')) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, url));
  }
  return NextResponse.redirect(new URL('/login?error=link_expired', url));
}
