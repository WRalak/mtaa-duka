import { colors, risk } from './colors';
import { radii, sizes, spacing } from './layout';
import { brandFontFamily, typeScale } from './typography';

/**
 * Tailwind 3 preset shared by NativeWind (mobile apps) and the admin web app — one source for colour,
 * type, spacing and radii. Class names: `bg-green-700`, `text-ink-3`, `rounded-lg`, `text-body`, `h-button`…
 */
const kebab = (s: string) => s.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();

const colorTokens: Record<string, string> = Object.fromEntries(Object.entries(colors).map(([k, v]) => [kebab(k), v]));
for (const [k, v] of Object.entries(risk)) {
  colorTokens[`risk-${k}`] = v.fg;
  colorTokens[`risk-${k}-bg`] = v.bg;
}

export const tailwindPreset = {
  theme: {
    extend: {
      colors: colorTokens,
      borderRadius: Object.fromEntries(Object.entries(radii).map(([k, v]) => [k, `${v}px`])),
      spacing: Object.fromEntries(Object.entries(spacing).map(([k, v]) => [k, `${v}px`])),
      height: { button: `${sizes.buttonPrimary}px`, 'button-rider': `${sizes.buttonRider}px`, 'button-sm': `${sizes.buttonSmall}px`, touch: `${sizes.minTouch}px`, tabbar: `${sizes.tabBar}px` },
      minHeight: { touch: `${sizes.minTouch}px` },
      fontSize: Object.fromEntries(
        Object.entries(typeScale).map(([k, v]) => [k, [`${v.size}px`, { lineHeight: `${v.lineHeight}px`, fontWeight: String(v.weight) }]]),
      ),
      // Web: Satoshi first; the system stack is the temporary development fallback (D-21).
      // Native text sets its family through @mtaani/design-system/native <Text>, which knows whether the Satoshi files are loaded.
      fontFamily: { sans: [brandFontFamily, 'system-ui', 'sans-serif'] },
    },
  },
} as const;

export default tailwindPreset;
