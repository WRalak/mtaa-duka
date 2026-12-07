import { CodeEntry, useAuth } from '@mtaani/auth';
import { router, useLocalSearchParams } from 'expo-router';

/** C04 OTP verification. On success the root stack moves to the signed-in screens. */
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
