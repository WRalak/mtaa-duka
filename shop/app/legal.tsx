import { LegalReader } from '@mtaani/auth';
import { useLocalSearchParams } from 'expo-router';

/** CP-14 Terms & Privacy reader (shared with C47). Open whether signed in or not: sign-up links here. */
export default function LegalScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return <LegalReader initial={id === 'privacy' ? 'privacy' : 'terms'} />;
}
