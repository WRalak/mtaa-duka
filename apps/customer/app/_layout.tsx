import { AppVariantProvider } from '@mtaani/ui';
import { colors, fontManifest } from '@mtaani/tokens';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  // Satoshi loads from the central manifest once the owner supplies the files (D-12);
  // until then the manifest is empty and the system font is the development fallback.
  const [loaded] = useFonts(fontManifest);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <AppVariantProvider value="customer">
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </AppVariantProvider>
    </SafeAreaProvider>
  );
}
