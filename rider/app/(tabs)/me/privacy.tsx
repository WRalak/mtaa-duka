import { PrivacyAndData, type PrivacyCopy } from '@mtaani/auth';
import { router } from 'expo-router';

const copy: PrivacyCopy = {
  exportWhat: 'Your account, settings, consents and activity.',
  whatGoes: 'Your name, phone number, settings and sign-in. You stop getting jobs.',
  keptNote: 'Jobs, earnings and payout records are kept for tax.',
};

/** R25–R27 Privacy & my data, delete account (30-day grace) and download my data (CP-13). */
export default function PrivacyScreen() {
  return <PrivacyAndData app="rider" copy={copy} openLegal={(id) => router.push({ pathname: '/legal', params: { id } })} />;
}
