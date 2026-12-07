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
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
      'CAMERA',
    ],
    blockedPermissions: [],
  },
  ios: { bundleIdentifier: 'ke.mtaani.rider', supportsTablet: false },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F7F5EF' }],
    ...([
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission:
            'Mtaani Rider shares your location during jobs so shops and customers can find you and deliveries can be confirmed.',
          isAndroidBackgroundLocationEnabled: true,
          isAndroidForegroundServiceEnabled: true,
        },
      ],
    ] as [string, Record<string, unknown>][]),
  ],
  experiments: { typedRoutes: true },
  extra: { apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default withEnvironment(config, pkg);
