import type { ExpoConfig } from 'expo/config';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withEnvironment } = require('@mtaani/config/expo-app-config') as { withEnvironment: (c: ExpoConfig, pkg: { version: string }) => ExpoConfig };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pkg = require('./package.json') as { version: string };

// High-priority request alerts with a loud sound (S21). The "loud bell" sound file is awaited (A-4); the Android channel is created in slice C.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
/** Production identity. Environment name, package-id suffix, version, runtime version and update channel: withEnvironment. */
const config: ExpoConfig = {
  name: 'Mtaani Duka',
  slug: 'mtaani-duka',
  scheme: 'mtaaniduka',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  android: {
    package: 'ke.mtaani.duka',
    // Declared only when a shipped feature uses it (store policy). Notifications arrive with incoming requests
    // (Slice C), camera with document upload (Slice B). The shop app never needs location.
    permissions: [],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.CAMERA',
    ],
  },
  ios: { bundleIdentifier: 'ke.mtaani.duka', supportsTablet: false },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F7F5EF' }],
  ],
  experiments: { typedRoutes: true },
  extra: { apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default withEnvironment(config, pkg);
