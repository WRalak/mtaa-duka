import { PrivacyAndData, type PrivacyCopy } from '@mtaani/auth';
import { router } from 'expo-router';

const copy: PrivacyCopy = {
  exportWhat: 'Your account, shop details, settings, consents and activity.',
  whatGoes: 'Your name, phone number, settings and sign-in. Your shop is hidden from customers and stops getting requests.',
  keptNote: 'Sales, commission and payout records are kept for tax.',
};

/** S27–S29 Privacy & my data, delete account (30-day grace) and download my data (CP-13). */
export default function PrivacyScreen() {
  return <PrivacyAndData app="shop" copy={copy} openLegal={(id) => router.push({ pathname: '/legal', params: { id } })} />;
}
