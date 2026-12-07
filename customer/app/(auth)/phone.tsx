import { PhoneEntry, useAuth } from '@mtaani/auth';
import { router } from 'expo-router';

/** C03 Phone number. */
export default function PhoneScreen() {
  const { sendCode } = useAuth();
  return (
    <PhoneEntry
      title="What’s your phone number?"
      intro="We’ll send a 6-digit code by SMS. Use your M-Pesa line so paying is one tap."
      onOpenLegal={(id) => router.push({ pathname: '/legal', params: { id } })}
      onSend={async (phone) => {
        const r = await sendCode(phone);
        if (!r.error) router.push({ pathname: '/code', params: { phone } });
        return r;
      }}
    />
  );
}
