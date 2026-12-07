'use client';
import { Button, CodeInput, Notice } from '@/components/forms';
import { supabaseBrowser } from '@/services/supabase/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { activateStaff } from '../actions';

/** A24 Set up your authenticator (step 2 of 2). Enrols TOTP with Supabase MFA, then activates staff access. */
export default function AuthenticatorPage() {
  const router = useRouter();
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = supabaseBrowser();
    (async () => {
      const { data: existing } = await sb.auth.mfa.listFactors();
      for (const f of existing?.all ?? []) if (f.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error: err } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Mtaani Ops ${new Date().toISOString().slice(0, 10)}` });
      if (err || !data) setError('Could not start authenticator set-up. Sign in again.');
      else setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    })();
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factor) return;
    setBusy(true);
    setError(null);
    const sb = supabaseBrowser();
    const { error: err } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (err) {
      setBusy(false);
      setError('That code didn’t match. Use the current code from your app.');
      return;
    }
    const res = await activateStaff();
    if (!res.ok && !res.message.includes('no pending staff invitation')) {
      setBusy(false);
      setError(res.message);
      return;
    }
    await sb.auth.refreshSession(); // the new token carries the staff role
    router.replace('/');
    router.refresh();
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-5">
      <span className="self-start rounded-md bg-[#EEEBE3] px-2 py-0.5 text-[11px] font-bold text-ink-2">Step 2 of 2 · Authenticator</span>
      <div className="flex flex-col gap-1">
        <h2 className="m-0 text-[28px] font-extrabold">Set up your authenticator</h2>
        <span className="text-[13px] text-ink-3">Required for every sign-in to Mtaani Ops.</span>
      </div>
      <div className="flex items-start gap-4">
        <div className="flex h-[168px] w-[168px] flex-none items-center justify-center rounded-xl border border-line bg-white">
          {factor ? <img src={factor.qr} alt="QR code for your authenticator app" width={150} height={150} /> : <span className="text-xs text-ink-3">Loading…</span>}
        </div>
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-[13px] text-ink-2">
          <li><b>1</b> · Install an authenticator app on your work phone, such as Google Authenticator or Microsoft Authenticator.</li>
          <li><b>2</b> · Scan the QR code with the app.</li>
          <li><b>3</b> · Type the 6-digit code it shows.</li>
        </ol>
      </div>
      {factor ? <div className="text-xs text-ink-3">Can’t scan? Enter this key in the app: <b className="font-mono tracking-[.08em] text-ink">{factor.secret}</b></div> : null}
      <CodeInput value={code} onChange={setCode} autoFocus />
      {error ? <Notice tone="err">{error}</Notice> : null}
      <Button type="submit" disabled={!factor || busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify and finish'}</Button>
      <Notice tone="info">Lost this phone later? A Super admin resets your authenticator after checking who you are, and a second Super admin approves it.</Notice>
    </form>
  );
}
