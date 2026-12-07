'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import { supabaseBrowser } from '@/services/supabase/client';
import Link from 'next/link';
import { useState } from 'react';

/** A25 Reset password. Always shows the same message, so it can't be used to find staff emails. */
export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await supabaseBrowser().auth.resetPasswordForEmail(email.trim().toLowerCase());
    setBusy(false);
    setSent(true);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Link href="/login" className="text-xs font-bold text-green-700">← Back to sign in</Link>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[28px] font-extrabold">Reset your password</h2>
        <span className="text-[13px] text-ink-3">Enter your @mtaani.co.ke email. We’ll send a reset link.</span>
      </div>
      <Field label="Work email" htmlFor="e25"><TextInput id="e25" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Button type="submit" disabled={busy || !email}>{busy ? 'Sending…' : 'Send reset link'}</Button>
      {sent ? <Notice tone="ok" title="Check your email.">If this address belongs to a staff account, a reset link is on its way.</Notice> : null}
      <div className="flex flex-col gap-2 rounded-lg border border-line bg-white p-3.5 text-[13px] text-ink-3">
        <b className="text-sm text-ink">After you open the link</b>
        You create a new password, then sign in with your authenticator code as usual. Resetting your password doesn’t remove your authenticator, and your other signed-in sessions are signed out.
      </div>
      <span className="text-xs text-ink-3">Reset links work once and expire after 24 hours.</span>
    </form>
  );
}
