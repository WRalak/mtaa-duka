import { Stack } from 'expo-router';

/** Sign-in and onboarding screens (no tabs). */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
