import {
  colors,
  nativeFontFamily,
  riderVariant,
  typeScale,
  type ColorToken,
  type TypeVariant,
} from '@mtaani/tokens';
import { Text as RNText, type TextProps } from 'react-native';
import { useAppVariant } from './AppVariant';

export interface MTextProps extends TextProps {
  variant?: TypeVariant;
  color?: ColorToken;
  tabular?: boolean;
}

/** All text goes through here so the font (Satoshi or the development fallback) is set in one place. */
export function Text({ variant = 'body', color = 'ink', tabular, style, ...rest }: MTextProps) {
  const app = useAppVariant();
  const v = typeScale[app === 'rider' ? riderVariant(variant) : variant];
  const family = nativeFontFamily(v.weight);
  return (
    <RNText
      {...rest}
      style={[
        {
          fontSize: v.size,
          lineHeight: v.lineHeight,
          color: colors[color],
          // With Satoshi loaded the family carries the weight; on the fallback we pass fontWeight instead.
          ...(family ? { fontFamily: family } : { fontWeight: String(v.weight) as '400' }),
          ...('uppercase' in v && v.uppercase
            ? { textTransform: 'uppercase' as const, letterSpacing: v.letterSpacing }
            : {}),
          ...(tabular ? { fontVariant: ['tabular-nums' as const] } : {}),
        },
        style,
      ]}
    />
  );
}
