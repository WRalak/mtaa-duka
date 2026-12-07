import { createMtaaniClient } from '@mtaani/api-client';
import { createSupabaseClient, type MtaaniSupabase } from '@mtaani/supabase-client';
import type { ClientApp } from '@mtaani/types';
import type { Session } from '@mtaani/supabase-client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Screen, StateMessage } from '@mtaani/design-system/native';
import { clientHeaderFor } from './clientInfo';
import { secureSessionStorage } from './secureStorage';

/** Terms/Privacy versions recorded with consent. Final legal text is pending (B-18); bump when it is published. */
export const TERMS_VERSION = 'pilot-draft-2026-12';
export const PRIVACY_VERSION = 'pilot-draft-2026-12';

export interface Me {
  id: string;
  roles: string[];
  profile: { fullName: string | null; locale: 'en' | 'sw'; phoneMasked: string | null; dataSaver?: boolean; smsUpdates?: boolean } | null;
}

type Api = ReturnType<typeof createMtaaniClient>;

export interface AuthValue {
  status: 'loading' | 'signedOut' | 'signedIn';
  session: Session | null;
  me: Me | null;
  supabase: MtaaniSupabase;
  api: Api;
  sendCode(phoneE164: string): Promise<{ error?: string }>;
  verifyCode(phoneE164: string, code: string): Promise<{ error?: string; wrongCode?: boolean }>;
  refreshMe(): Promise<Me | null>;
  signOut(): Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}

/** Message from the API error envelope `{ error: { code, message } }`. */
export function apiErrorMessage(e: unknown, fallback = 'Something went wrong. Try again.'): string {
  const m = (e as { error?: { message?: string } } | undefined)?.error?.message;
  return typeof m === 'string' && m.length > 0 ? m : fallback;
}
export function apiErrorCode(e: unknown): string | undefined {
  return (e as { error?: { code?: string } } | undefined)?.error?.code;
}

export function sendCodeError(status?: number): string {
  return status === 429 ? 'Too many codes requested. Wait a few minutes and try again.' : 'We couldn’t send the code. Check the number and try again.';
}

export interface AuthConfig { supabaseUrl?: string; supabaseAnonKey?: string; apiUrl?: string }

/** Phone + SMS code sign-in through Supabase Auth (codes sent by Africa's Talking), then registration with the API. */
export function AuthProvider({ app, config, children }: { app: ClientApp; config: AuthConfig; children: React.ReactNode }) {
  if (!config.supabaseUrl || !config.supabaseAnonKey || !config.apiUrl) {
    return (
      <Screen style={{ justifyContent: 'center' }}>
        <StateMessage title="App not configured" body="Set EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY and EXPO_PUBLIC_API_URL (see the app's .env.example) and restart." />
      </Screen>
    );
  }
  return <ConfiguredAuth app={app} url={config.supabaseUrl} anonKey={config.supabaseAnonKey} apiUrl={config.apiUrl}>{children}</ConfiguredAuth>;
}

function ConfiguredAuth({ app, url, anonKey, apiUrl, children }: { app: ClientApp; url: string; anonKey: string; apiUrl: string; children: React.ReactNode }) {
  const supabase = useMemo(() => createSupabaseClient(url, anonKey, secureSessionStorage), [url, anonKey]);
  const api = useMemo(
    () =>
      createMtaaniClient({
        baseUrl: apiUrl,
        getAccessToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
        clientHeader: clientHeaderFor(app),
      }),
    [supabase, apiUrl, app],
  );
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<AuthValue['status']>('loading');
  const [me, setMe] = useState<Me | null>(null);

  const loadMe = useCallback(async (): Promise<Me | null> => {
    const { data } = await api.GET('/v1/me');
    const m = (data as Me | undefined) ?? null;
    setMe(m);
    return m;
  }, [api]);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) await loadMe().catch(() => null);
      setStatus(data.session ? 'signedIn' : 'signedOut');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // SIGNED_IN is handled by verifyCode, which registers first; everything else follows the session.
      if (event === 'SIGNED_OUT') {
        setMe(null);
        setStatus('signedOut');
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadMe]);

  const value: AuthValue = {
    status, session, me, supabase, api,
    async sendCode(phone) {
      const { error } = await supabase.auth.signInWithOtp({ phone, options: { channel: 'sms' } });
      return error ? { error: sendCodeError(error.status) } : {};
    },
    async verifyCode(phone, code) {
      const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: 'sms' });
      if (error || !data.session) {
        if (error?.status === 429) return { error: 'Too many tries. Wait 10 minutes, then try again.' };
        return { error: 'Wrong code.', wrongCode: true };
      }
      // Create the profile and record consent for this app; roles come back in a fresh token.
      const reg = await api.POST('/v1/me/register', { body: { app, termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION } });
      if (reg.error) {
        await supabase.auth.signOut();
        return { error: apiErrorMessage(reg.error, 'We couldn’t finish signing you in. Try again.') };
      }
      await supabase.auth.refreshSession();
      await loadMe();
      setStatus('signedIn');
      return {};
    },
    refreshMe: loadMe,
    async signOut() {
      await supabase.auth.signOut();
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
