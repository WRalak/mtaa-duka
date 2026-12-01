import { colors, nativeFontFamily, riderVariant, typeScale, type ColorToken, type TypeVariant } from '@mtaani/tokens';
import { Text as RNText, type TextProps } from 'react-native';
import { useAppVariant } from './AppVariant';

export interface MTextProps extends TextProps {
  variant?: TypeVariant;
  color?: ColorToken;
  tabular?: boolean;
  /** Overrides the weight of the variant (e.g. 600 for labels, 800 for money). */
  weight?: 400 | 500 | 600 | 700 | 800;
}

/**
 * All text goes through here so the font (Satoshi, or the development fallback until the files arrive, D-21)
 * is chosen in one place. Layout/colour utilities can still be added with `className`.
 */
export function Text({ variant = 'body', color = 'ink', tabular, weight, style, ...rest }: MTextProps) {
  const app = useAppVariant();
  const v = typeScale[app === 'rider' ? riderVariant(variant) : variant];
  const w = weight ?? v.weight;
  const family = nativeFontFamily((w >= 800 ? 800 : w >= 700 ? 700 : w >= 500 ? 500 : 400) as 400 | 500 | 700 | 800);
  return (
    <RNText
      {...rest}
      style={[
        {
          fontSize: v.size,
          lineHeight: v.lineHeight,
          color: colors[color],
          ...(family ? { fontFamily: family } : { fontWeight: String(w) as '400' }),
          ...('uppercase' in v && v.uppercase ? { textTransform: 'uppercase' as const, letterSpacing: v.letterSpacing } : {}),
          ...(tabular ? { fontVariant: ['tabular-nums' as const] } : {}),
        },
        style,
      ]}
    />
  );
}
