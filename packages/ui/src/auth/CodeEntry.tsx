import { formatPhone } from '@mtaani/utils';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button } from '../Button';
import { Otp } from '../Otp';
import { Text } from '../Text';
import { Toast } from '../Toast';
import { clearWrongCodes, lockedUntil, RESEND_SECONDS, recordWrongCode } from './codeAttempts';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * C04 / C43 / R24: 6-digit code with SMS auto-fill, 60 s resend timer, 3 wrong codes → 10-minute wait.
 * "Call me with the code instead" is not shown: no voice-code provider is connected yet.
 */
export function CodeEntry({ phoneE164, sentToLabel = 'Sent to', confirmLabel = 'Verify', children, onChangeNumber, onVerify, onResend }: {
  phoneE164: string;
  sentToLabel?: string;
  confirmLabel?: string;
  /** Extra content under the code (e.g. C43 "After you confirm"). */
  children?: React.ReactNode;
  onChangeNumber: () => void;
  onVerify: (code: string) => Promise<{ error?: string; wrongCode?: boolean }>;
  onResend: () => Promise<{ error?: string }>;
}) {
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  const [lockUntil, setLockUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ title?: string; body: string } | null>(null);
  const [otpKey, setOtpKey] = useState(0);

  useEffect(() => {
    void lockedUntil(phoneE164).then(setLockUntil);
    const t = setInterval(() => {
      setNow(Date.now());
      setResendIn((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [phoneE164]);

  const locked = lockUntil !== null && lockUntil > now;

  async function verify(c: string) {
    if (locked || c.length !== 6) return;
    setBusy(true);
    setError(null);
    const r = await onVerify(c);
    setBusy(false);
    if (!r.error) {
      await clearWrongCodes();
      return;
    }
    if (r.wrongCode) {
      const w = await recordWrongCode(phoneE164);
      setLockUntil(w.lockedUntil);
      setCode('');
      setOtpKey((k) => k + 1);
      setError(w.lockedUntil
        ? { title: 'Too many wrong codes.', body: 'Wait 10 minutes, then try again.' }
        : { title: 'Wrong code.', body: `${w.triesLeft} ${w.triesLeft === 1 ? 'try' : 'tries'} left. Check the latest SMS from MTAANI.` });
    } else setError({ body: r.error });
  }

  return (
    <ScrollView contentContainerClassName="flex-grow gap-[14px] bg-bg px-5 py-6" keyboardShouldPersistTaps="handled">
      <Text variant="title">Enter the code</Text>
      <Text color="ink2">
        {sentToLabel} <Text weight={700}>{formatPhone(phoneE164)}</Text>.{' '}
        <Text color="green700" weight={700} onPress={onChangeNumber}>Change</Text>
      </Text>
      <Otp key={otpKey} onComplete={(c) => { setCode(c); void verify(c); }} />
      {!error && !locked ? <Text variant="caption" color="ink3">Waiting for SMS… we’ll fill it in for you.</Text> : null}
      {error ? <Toast tone="err" title={error.title} body={error.body} /> : null}
      {locked && !error ? <Toast tone="err" title="Too many wrong codes." body={`Try again in ${mmss(Math.ceil((lockUntil - now) / 1000))}.`} /> : null}
      {resendIn > 0 ? (
        <Text variant="caption" color="ink2">Resend code in <Text variant="caption" weight={700} tabular>{mmss(resendIn)}</Text></Text>
      ) : (
        <Text
          variant="caption"
          color="green700"
          weight={700}
          accessibilityRole="button"
          onPress={async () => {
            setError(null);
            const r = await onResend();
            if (r.error) setError({ body: r.error });
            else setResendIn(RESEND_SECONDS);
          }}
        >
          Resend code
        </Text>
      )}
      {children}
      <View className="flex-1" />
      <Button label={confirmLabel} busy={busy} busyLabel="Checking…" disabled={locked || code.length !== 6} onPress={() => void verify(code)} />
    </ScrollView>
  );
}
