import type { ExpoConfig } from 'expo/config';

// Foreground location only (coverage, drop pin). No background location.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
const env = process.env.APP_ENV ?? 'development';

const config: ExpoConfig = {
  name: env === 'production' ? 'Mtaani' : 'Mtaani ({env})'.replace('{env}', env),
  slug: 'mtaani-customer',
  scheme: 'mtaani',
  version: '0.1.0',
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
  extra: { appEnv: env, apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default config;
