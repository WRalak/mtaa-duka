import type { ExpoConfig } from 'expo/config';

// The ONLY app with background location (job tracking). Google Play requires a prominent disclosure screen (RP-11) before asking.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
const env = process.env.APP_ENV ?? 'development';

const config: ExpoConfig = {
  name: env === 'production' ? 'Mtaani Rider' : 'Mtaani Rider ({env})'.replace('{env}', env),
  slug: 'mtaani-rider',
  scheme: 'mtaanirider',
  version: '0.1.0',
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
  extra: { appEnv: env, apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default config;
