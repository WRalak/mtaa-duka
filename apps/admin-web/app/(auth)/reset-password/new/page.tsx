'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import { supabaseBrowser } from '@/services/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PasswordRules, passwordProblems } from '../../PasswordRules';

/** New password after a reset link (same form as A23). Signs out every session, then back to A01. */
export default function NewPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { supabaseBrowser().auth.getUser().then(({ data }) => setEmail(data.user?.email ?? '')); }, []);
  const problems = passwordProblems(pw, email);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const sb = supabaseBrowser();
    const { error: err } = await sb.auth.updateUser({ password: pw });
    if (err) {
      setBusy(false);
      setError('Could not save the password. The link may have expired — request a new one.');
      return;
    }
    await sb.auth.signOut({ scope: 'global' }); // N-18: end every session after a reset
    router.replace('/login');
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1"><h2 className="m-0 text-[28px] font-extrabold">Choose a new password</h2><span className="text-[13px] text-ink-3">{email}</span></div>
      <Field label="New password" htmlFor="np"><TextInput id="np" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
      <PasswordRules password={pw} email={email} />
      <Field label="Type it again" htmlFor="na" error={again && again !== pw ? 'The passwords don’t match.' : null}>
        <TextInput id="na" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
      </Field>
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button type="submit" disabled={busy || problems.length > 0 || pw !== again}>{busy ? 'Saving…' : 'Save and sign in again'}</Button>
    </form>
  );
}
