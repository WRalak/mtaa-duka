import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLIENT_APP_INFO, parseAppEnv } from '../src';

const appsDir = join(import.meta.dirname, '..', '..', '..', 'apps');

describe('constants', () => {
  it('falls back to development for unknown environments', () => {
    expect(parseAppEnv('staging')).toBe('staging');
    expect(parseAppEnv('prod')).toBe('development');
    expect(parseAppEnv(undefined)).toBe('development');
  });
  // app.config.ts is evaluated by the Expo CLI and keeps its own literals; this guards them against drift.
  it.each(Object.entries(CLIENT_APP_INFO))('%s app config uses the shared store identity', (app, info) => {
    const src = readFileSync(join(appsDir, `${app}-mobile`, 'app.config.ts'), 'utf8');
    for (const v of [info.slug, info.androidPackage, info.iosBundleId, info.scheme, info.name]) expect(src).toContain(`'${v}'`);
  });
});
