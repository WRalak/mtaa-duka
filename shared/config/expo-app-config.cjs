// Per-environment Expo config shared by the three mobile apps. Plain CommonJS so the Expo CLI and EAS can load it
// without a TypeScript step. Each app keeps its own identity, permissions and plugins in its app.config.ts.
//
// APP_ENV           development | staging | production (set per EAS build profile in eas.json)
// EAS_PROJECT_ID    the app's own EAS project (each app has its own project, builds and update channels)
// EXPO_OWNER        Expo organisation account that owns the three projects
const ENVS = ['development', 'staging', 'production'];

/**
 * Removed from every app's merged Android manifest. Expo and libraries add these by default; no Mtaani feature
 * needs them, and store review treats unexplained sensitive permissions as a defect (photos are picked with the
 * system picker, which needs no storage permission).
 */
const ALWAYS_BLOCKED = [
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.SYSTEM_ALERT_WINDOW',
];

/**
 * @param {import('expo/config').ExpoConfig} base production identity of the app
 * @param {{ version: string }} pkg the app's package.json (its version is the store version)
 */
function withEnvironment(base, pkg) {
  const env = ENVS.includes(process.env.APP_ENV) ? process.env.APP_ENV : 'development';
  const suffix = env === 'production' ? '' : env === 'staging' ? '.staging' : '.dev';
  const projectId = process.env.EAS_PROJECT_ID;
  return {
    ...base,
    // Staging and development builds install next to production with their own name and package id.
    name: env === 'production' ? base.name : `${base.name} (${env})`,
    version: pkg.version,
    owner: process.env.EXPO_OWNER || undefined,
    android: {
      ...base.android,
      package: `${base.android.package}${suffix}`,
      blockedPermissions: [...new Set([...(base.android.blockedPermissions ?? []), ...ALWAYS_BLOCKED])],
    },
    ios: { ...base.ios, bundleIdentifier: `${base.ios.bundleIdentifier}${suffix}` },
    // An over-the-air update only reaches binaries with the same native fingerprint.
    runtimeVersion: { policy: 'fingerprint' },
    updates: projectId
      ? { url: `https://u.expo.dev/${projectId}`, checkAutomatically: 'ON_LOAD', fallbackToCacheTimeout: 0 }
      : { enabled: false },
    extra: { ...base.extra, appEnv: env, ...(projectId ? { eas: { projectId } } : {}) },
  };
}

module.exports = { withEnvironment, ENVS, ALWAYS_BLOCKED };
