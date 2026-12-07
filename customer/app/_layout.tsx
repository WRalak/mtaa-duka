import '../global.css';
import { fontManifest } from '@mtaani/design-system';
import { AuthProvider, AuthStack } from '@mtaani/auth';
import { AppVariantProvider } from '@mtaani/design-system/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { queryClient } from '../src/services/query-client';

/**
 * Providers: query cache, theme (app variant), fonts, auth (Supabase session in the device keystore, phone + SMS code).
 * Satoshi loads from the central manifest once the owner supplies the files (D-21); until then the system font is used.
 */
export default function RootLayout() {
  const [loaded] = useFonts(fontManifest);
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AppVariantProvider value="customer">
          <StatusBar style="dark" />
          <SafeAreaView style={{ flex: 1 }} edges={['top']}>
            <AuthProvider
              app="customer"
              config={{
                supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
                supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
                apiUrl: process.env.EXPO_PUBLIC_API_URL,
                appName: 'Mtaani',
              }}
            >
              <AuthStack tagline="Your neighbourhood shops, delivered." signedInRoutes={['(tabs)', 'request/index', 'quotes/[requestId]/index', 'checkout/[orderId]/index', 'track/[orderId]/index', 'location', 'estate']} />
            </AuthProvider>
          </SafeAreaView>
        </AppVariantProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
