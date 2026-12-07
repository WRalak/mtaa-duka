import { colors } from '@mtaani/design-system';
import { Stack } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@mtaani/design-system/native';
import { useAuth } from './AuthProvider';

/** C01 splash: shown while the saved session is read from the keystore. */
export function Splash({ tagline }: { tagline: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-green-700 px-8">
      <Text variant="display" color="white" weight={800} accessibilityRole="header">mtaani</Text>
      <Text color="white" style={{ textAlign: 'center', opacity: 0.85 }}>{tagline}</Text>
    </View>
  );
}

/**
 * Root stack split by session: `(auth)` only when signed out, the listed routes only when signed in.
 * Leaving one side (sign in / sign out) moves the person to the other automatically.
 */
export function AuthStack({ tagline, signedInRoutes }: { tagline: string; signedInRoutes: string[] }) {
  const { status } = useAuth();
  if (status === 'loading') return <Splash tagline={tagline} />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={status === 'signedIn'}>
        {signedInRoutes.map((name) => <Stack.Screen key={name} name={name} />)}
      </Stack.Protected>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
