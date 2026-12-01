import { manifest } from './fonts.manifest';
import { satoshiFiles, type FontWeight } from './typography';

export type FontStatus = 'ready' | 'awaiting-files';

/** Centralised font state. Screens never reference font files directly. */
export const fontStatus: FontStatus =
  Object.keys(manifest).length === Object.keys(satoshiFiles).length ? 'ready' : 'awaiting-files';

/**
 * Family name to use for a given weight on native platforms.
 * When files are missing this returns undefined so the platform system font is used (development fallback).
 */
export function nativeFontFamily(weight: FontWeight): string | undefined {
  return fontStatus === 'ready' ? satoshiFiles[weight] : undefined;
}

export { manifest as fontManifest };
