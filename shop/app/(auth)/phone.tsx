import { PhoneEntry, useAuth } from '@mtaani/auth';
import { router } from 'expo-router';

/** Shop phone sign-in (C03 pattern; shop owners and staff use the same number they registered). */
export default function PhoneScreen() {
  const { sendCode } = useAuth();
  return (
    <PhoneEntry
      title="Your phone number"
      intro="We’ll send a 6-digit code by SMS. Use the number your shop is registered with."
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
