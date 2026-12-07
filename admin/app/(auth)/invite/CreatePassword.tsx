'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import { supabaseBrowser } from '@/services/supabase/client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PasswordRules, passwordProblems } from '../PasswordRules';

export function CreatePassword({ email }: { email: string }) {
  const router = useRouter();
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const problems = passwordProblems(pw, email);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (problems.length || pw !== again) return;
    setBusy(true);
    const { error: err } = await supabaseBrowser().auth.updateUser({ password: pw });
    setBusy(false);
    if (err) setError(err.message.includes('pwned') || err.message.includes('leak') ? 'That password is known from data leaks. Choose another.' : 'Could not save the password. Try again.');
    else router.push('/invite/authenticator');
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Field label="Work email" htmlFor="e23"><TextInput id="e23" value={email} readOnly className="bg-[#FAF9F5]" /></Field>
      <Field label="Create a password" htmlFor="p23"><TextInput id="p23" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
      <PasswordRules password={pw} email={email} />
      <Field label="Type it again" htmlFor="c23" error={again && again !== pw ? 'The passwords don’t match.' : null}>
        <TextInput id="c23" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} invalid={Boolean(again && again !== pw)} />
      </Field>
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button type="submit" disabled={busy || problems.length > 0 || pw !== again}>{busy ? 'Saving…' : 'Continue to authenticator setup'}</Button>
    </form>
  );
}
