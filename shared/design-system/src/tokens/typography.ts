/**
 * Typography. Satoshi is the required brand typeface (decision D-12).
 * The owner supplies the font files; until then `fontStatus` is 'awaiting-files' and apps render with
 * the platform system font as a temporary DEVELOPMENT fallback only. Typography is not signed off in this state.
 * No other named font may be substituted without approval.
 */
export const brandFontFamily = 'Satoshi' as const;

/** Expected file names in packages/design-system/fonts (see fonts/README.md). Weight 800 maps to Black — see open item A-3. */
export const satoshiFiles = {
  400: 'Satoshi-Regular',
  500: 'Satoshi-Medium',
  700: 'Satoshi-Bold',
  800: 'Satoshi-Black',
} as const;

export type FontWeight = keyof typeof satoshiFiles;

/** Type scale from the brand board: size / line height / weight. Rider app steps every size up one level. */
export const typeScale = {
  display: { size: 30, lineHeight: 36, weight: 800 },
  title: { size: 24, lineHeight: 30, weight: 800 },
  heading: { size: 20, lineHeight: 26, weight: 700 },
  subhead: { size: 16, lineHeight: 22, weight: 700 },
  body: { size: 15, lineHeight: 22, weight: 400 },
  caption: { size: 13, lineHeight: 18, weight: 400 },
  small: { size: 12, lineHeight: 16, weight: 400 },
  overline: { size: 11, lineHeight: 14, weight: 700, letterSpacing: 0.88, uppercase: true },
} as const satisfies Record<
  string,
  { size: number; lineHeight: number; weight: FontWeight; letterSpacing?: number; uppercase?: boolean }
>;

export type TypeVariant = keyof typeof typeScale;

const order: TypeVariant[] = [
  'overline',
  'small',
  'caption',
  'body',
  'subhead',
  'heading',
  'title',
  'display',
];

/** Rider app: "bumps every step up one size for reading on a moving bike". */
export function riderVariant(v: TypeVariant): TypeVariant {
  const i = order.indexOf(v);
  return order[Math.min(i + 1, order.length - 1)] as TypeVariant;
}

/** Web font stack: Satoshi first; generic system stack is the temporary development fallback. */
export const webFontStack = `'${brandFontFamily}', system-ui, sans-serif`;
