import type { ExpoConfig } from 'expo/config';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withEnvironment } = require('@mtaani/config/expo-app-config') as { withEnvironment: (c: ExpoConfig, pkg: { version: string }) => ExpoConfig };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pkg = require('./package.json') as { version: string };

// The ONLY app with background location (job tracking). Google Play requires a prominent disclosure screen (RP-11) before asking.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
/** Production identity. Environment name, package-id suffix, version, runtime version and update channel: withEnvironment. */
const config: ExpoConfig = {
  name: 'Mtaani Rider',
  slug: 'mtaani-rider',
  scheme: 'mtaanirider',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  android: {
    package: 'ke.mtaani.rider',
    // Declared only when a shipped feature uses it (store policy). Location, background location with its
    // prominent disclosure (RP-11) and the foreground service arrive with jobs (Slice E); camera with proofs.
    permissions: [],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      'android.permission.CAMERA',
    ],
  },
  ios: { bundleIdentifier: 'ke.mtaani.rider', supportsTablet: false },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F7F5EF' }],
  ],
  experiments: { typedRoutes: true },
  extra: { apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default withEnvironment(config, pkg);
