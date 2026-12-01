/** N-18 (pilot assumption): at least 12 characters with letters and digits; not the name or email. Leaked-password checks run in Supabase. */
export function passwordProblems(pw: string, email: string): string[] {
  const p: string[] = [];
  if (pw.length < 12) p.push('length');
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) p.push('mix');
  const local = email.split('@')[0]?.toLowerCase();
  if (local && local.length >= 3 && pw.toLowerCase().includes(local)) p.push('email');
  return p;
}

export function PasswordRules({ password, email }: { password: string; email: string }) {
  const p = passwordProblems(password, email);
  const row = (ok: boolean, text: string) => (
    <div className="flex items-center gap-2 text-[13px] text-ink-3"><span className={ok ? 'text-ok' : 'text-err'}>{ok ? '✓' : '×'}</span>{text}</div>
  );
  return (
    <div className="flex flex-col gap-1">
      {row(!p.includes('length'), 'At least 12 characters')}
      {row(!p.includes('mix'), 'Letters and numbers')}
      {row(!p.includes('email'), 'Doesn’t contain your email name')}
    </div>
  );
}
