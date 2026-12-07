'use client';
import { Button, CodeInput, Field, Notice, TextInput } from '@/components/forms';
import { supabaseBrowser } from '@/services/supabase/client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

/** A01 Staff sign in: work email + password + authenticator code, every time (D-14). */
function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const codeOnly = params.get('step') === 'code';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title: string; body: string } | null>(
    params.get('error') === 'no_access' ? { title: 'No access.', body: 'This account is not an active Mtaani staff account.' } : null,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const sb = supabaseBrowser();
    try {
      if (!codeOnly) {
        const { error: signInError } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (signInError) {
          setError(signInError.status === 429
            ? { title: 'Sign-in blocked.', body: 'Too many attempts. Try again in 15 minutes or contact security.' }
            : { title: 'Wrong email or password.', body: 'Check them and try again.' });
          return;
        }
      }
      const { data: factors } = await sb.auth.mfa.listFactors();
      const totp = factors?.totp.find((f) => f.status === 'verified');
      if (!totp) {
        router.replace('/invite/authenticator');
        return;
      }
      const { error: mfaError } = await sb.auth.mfa.challengeAndVerify({ factorId: totp.id, code });
      if (mfaError) {
        setError({ title: 'Wrong authenticator code.', body: 'Use the current 6-digit code from your app.' });
        return;
      }
      router.replace('/');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[28px] font-extrabold">Staff sign in</h2>
        <span className="text-[13px] text-ink-3">Use your @mtaani.co.ke account.</span>
      </div>
      {!codeOnly && (
        <>
          <Field label="Work email" htmlFor="em">
            <TextInput id="em" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" htmlFor="pw" aside={<Link href="/reset-password" className="text-xs font-bold text-green-700">Forgot?</Link>}>
            <TextInput id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </>
      )}
      <Field label="Authenticator code" hint="Required for every sign-in. Lost your device? Ask a Super admin.">
        <CodeInput value={code} onChange={setCode} autoFocus={codeOnly} />
      </Field>
      {error ? <Notice tone="err" title={error.title}>{error.body}</Notice> : null}
      <Button type="submit" disabled={busy || code.length !== 6}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      <div className="flex justify-between text-xs text-ink-3"><span>Session ends after 30 min idle</span><span>Nairobi</span></div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
