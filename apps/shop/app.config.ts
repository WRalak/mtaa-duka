import type { ExpoConfig } from 'expo/config';

// High-priority request alerts with a loud sound (S21). The "loud bell" sound file is awaited (A-4); the Android channel is created in slice C.
// App icon and splash artwork are awaited from the owner (A-5); Expo defaults are used until then.
const env = process.env.APP_ENV ?? 'development';

const config: ExpoConfig = {
  name: env === 'production' ? 'Mtaani Duka' : 'Mtaani Duka ({env})'.replace('{env}', env),
  slug: 'mtaani-duka',
  scheme: 'mtaaniduka',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  android: {
    package: 'ke.mtaani.duka',
    permissions: ['CAMERA', 'POST_NOTIFICATIONS'],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
    ],
  },
  ios: { bundleIdentifier: 'ke.mtaani.duka', supportsTablet: false },
  plugins: [
    'expo-router',
    'expo-font',
    ['expo-splash-screen', { backgroundColor: '#F7F5EF' }],
    ...([['expo-notifications', { sounds: [] }]] as [string, Record<string, unknown>][]),
  ],
  experiments: { typedRoutes: true },
  extra: { appEnv: env, apiUrl: process.env.EXPO_PUBLIC_API_URL ?? null },
};

export default config;
