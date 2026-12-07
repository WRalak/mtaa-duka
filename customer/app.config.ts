import type { ExpoConfig } from 'expo/config';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { withEnvironment } = require('@mtaani/config/expo-app-config') as { withEnvironment: (c: ExpoConfig, pkg: { version: string }) => ExpoConfig };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pkg = require('./package.json') as { version: string };

// Foreground location only (coverage, drop pin). No background location.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
/** Production identity. Environment name, package-id suffix, version, runtime version and update channel: withEnvironment. */
const config: ExpoConfig = {
  name: 'Mtaani',
  slug: 'mtaani-customer',
  scheme: 'mtaani',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  android: {
    package: 'ke.mtaani.customer',
    permissions: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'CAMERA'],
    blockedPermissions: ['android.permission.ACCESS_BACKGROUND_LOCATION'],
  },
  ios: { bundleIdentifier: 'ke.mtaani.customer', supportsTablet: false },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F7F5EF' }],
    ...([
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'Mtaani uses your location to show shops near you and guide your rider to the gate.',
        },
      ],
    ] as [string, Record<string, unknown>][]),
  ],
  experiments: { typedRoutes: true },
  extra: { apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default withEnvironment(config, pkg);
