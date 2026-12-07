// Store policy guard: the app declares only permissions a shipped feature uses (foreground location for coverage and the drop pin (C05)).
// Adding a permission means changing this allowlist in the same pull request as the feature that needs it.
import type { ExpoConfig } from 'expo/config';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('../app.config').default as ExpoConfig;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ALWAYS_BLOCKED } = require('@mtaani/config/expo-app-config') as { ALWAYS_BLOCKED: string[] };

describe('declared permissions', () => {
  it('Android declares only the allowlisted permissions', () => {
    expect(config.android?.permissions ?? []).toEqual(['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION']);
  });
  it('Android removes the Expo default storage and overlay permissions', () => {
    expect(config.android?.blockedPermissions).toEqual(expect.arrayContaining(ALWAYS_BLOCKED));
  });
  it('no background location in this app', () => {
    expect(config.android?.blockedPermissions).toContain('android.permission.ACCESS_BACKGROUND_LOCATION');
    expect(JSON.stringify(config.plugins ?? [])).not.toMatch(/BackgroundLocationEnabled":true/);
  });
});
