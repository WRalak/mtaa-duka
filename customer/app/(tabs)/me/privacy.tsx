import { PrivacyAndData, type PrivacyCopy } from '@mtaani/auth';
import { router } from 'expo-router';

const copy: PrivacyCopy = {
  exportWhat: 'Your profile, settings, consents and activity.',
  whatGoes: 'Your name, phone number, saved places, settings and sign-in. Riders and shops no longer see you.',
};

/** C44–C46 Privacy & my data, delete account (30-day grace) and download my data (CP-13). */
export default function PrivacyScreen() {
  return <PrivacyAndData app="customer" copy={copy} openLegal={(id) => router.push({ pathname: '/legal', params: { id } })} />;
}
