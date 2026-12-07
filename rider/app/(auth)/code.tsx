import { CodeEntry, useAuth } from '@mtaani/auth';
import { router, useLocalSearchParams } from 'expo-router';

/** R24 Rider code verification. New riders continue to documents (R02, slice B); approved riders to Jobs (R03). On success the root stack moves to the signed-in screens. */
export default function CodeScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { sendCode, verifyCode } = useAuth();
  return (
    <CodeEntry
      phoneE164={phone}
      onChangeNumber={() => router.back()}
      onVerify={(code) => verifyCode(phone, code)}
      onResend={() => sendCode(phone)}
    />
  );
}
