import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { colors, fontStatus, nativeFontFamily, radii, riderVariant, risk, tailwindPreset } from '../src/tokens';

const css = readFileSync(join(import.meta.dirname, '../../../docs/design/mtaani.css'), 'utf8');
const root = css.match(/:root\{([^}]*)\}/)?.[1] ?? '';
const cssVar = (name: string) =>
  root
    .match(new RegExp(`--${name}:([^;]+);`))?.[1]
    ?.trim()
    .toUpperCase();

describe('tokens match docs/design/mtaani.css', () => {
  it.each([
    ['g900', colors.green900],
    ['g800', colors.green800],
    ['g700', colors.green700],
    ['g600', colors.green600],
    ['g200', colors.green200],
    ['g100', colors.green100],
    ['g50', colors.green50],
    ['amber', colors.amber],
    ['amber700', colors.amber700],
    ['amber100', colors.amber100],
    ['clay', colors.clay],
    ['clay100', colors.clay100],
    ['ink', colors.ink],
    ['ink2', colors.ink2],
    ['ink3', colors.ink3],
    ['line', colors.line],
    ['line2', colors.line2],
    ['bg', colors.bg],
    ['ok', colors.ok],
    ['okbg', colors.okBg],
    ['warn', colors.warn],
    ['warnbg', colors.warnBg],
    ['err', colors.err],
    ['errbg', colors.errBg],
    ['info', colors.info],
    ['infobg', colors.infoBg],
    ['rlow', risk.low.fg],
    ['rlowbg', risk.low.bg],
    ['rmed', risk.medium.fg],
    ['rmedbg', risk.medium.bg],
    ['rhigh', risk.high.fg],
    ['rhighbg', risk.high.bg],
    ['rcrit', risk.critical.fg],
    ['rcritbg', risk.critical.bg],
  ])('--%s', (name, value) => {
    expect(cssVar(name)).toBe(value.toUpperCase());
  });

  it('radii', () => {
    expect(cssVar('r-sm')).toBe(`${radii.sm}PX`);
    expect(cssVar('r-md')).toBe(`${radii.md}PX`);
    expect(cssVar('r-lg')).toBe(`${radii.lg}PX`);
    expect(cssVar('r-xl')).toBe(`${radii.xl}PX`);
  });
});

describe('fonts', () => {
  it('stays on the development fallback until Satoshi files are supplied', () => {
    expect(fontStatus).toBe('awaiting-files');
    expect(nativeFontFamily(700)).toBeUndefined();
  });
});

describe('helpers', () => {
  it('rider variant steps up one size', () => {
    expect(riderVariant('body')).toBe('subhead');
    expect(riderVariant('display')).toBe('display');
  });
  it('Tailwind preset exposes token colours, radii and type scale', () => {
    const ext = tailwindPreset.theme.extend;
    expect(ext.colors['green-700']).toBe('#0A6B4B');
    expect(ext.colors['ink-3']).toBe('#5B6A63');
    expect(ext.colors['risk-critical-bg']).toBe('#B42318');
    expect(ext.borderRadius.lg).toBe('16px');
    expect(ext.fontSize.body).toEqual(['15px', { lineHeight: '22px', fontWeight: '400' }]);
    expect(ext.fontFamily.sans[0]).toBe('Satoshi');
  });
});
