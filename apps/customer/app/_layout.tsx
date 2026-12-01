import '../global.css';
import { colors, fontManifest } from '@mtaani/tokens';
import { AppVariantProvider } from '@mtaani/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '../src/lib/query-client';

/**
 * Providers: query cache, theme (app variant), fonts. The auth provider (Supabase session, phone OTP)
 * is added in slice A. Satoshi loads from the central manifest once the owner supplies the files (D-21);
 * until then the system font is the development fallback.
 */
export default function RootLayout() {
  const [loaded] = useFonts(fontManifest);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppVariantProvider value="customer">
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
        </AppVariantProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
