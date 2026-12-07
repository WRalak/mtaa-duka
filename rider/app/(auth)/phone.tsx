import { PhoneEntry, useAuth } from '@mtaani/auth';
import { router } from 'expo-router';

/** R23 Rider phone sign-in. */
export default function PhoneScreen() {
  const { sendCode } = useAuth();
  return (
    <PhoneEntry
      title="Your phone number"
      intro="We’ll send a 6-digit code by SMS. New and returning riders use the same number."
      termsUrl={process.env.EXPO_PUBLIC_TERMS_URL}
      privacyUrl={process.env.EXPO_PUBLIC_PRIVACY_URL}
      onSend={async (phone) => {
        const r = await sendCode(phone);
        if (!r.error) router.push({ pathname: '/code', params: { phone } });
        return r;
      }}
    />
  );
}
