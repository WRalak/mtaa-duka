import { colors, radii, sizes } from '@mtaani/tokens';
import { Pressable, StyleSheet } from 'react-native';
import { useAppVariant } from './AppVariant';
import { Text } from './Text';

type Kind = 'primary' | 'secondary' | 'ghost' | 'danger';

const look: Record<Kind, { bg: string; fg: keyof typeof colors; border?: string }> = {
  primary: { bg: colors.green700, fg: 'white' },
  secondary: { bg: colors.white, fg: 'ink', border: colors.line },
  ghost: { bg: 'transparent', fg: 'green700' },
  danger: { bg: colors.white, fg: 'err', border: colors.line },
};

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  kind?: Kind;
  size?: 'default' | 'small';
  disabled?: boolean;
  /** Shown while work is in progress (e.g. "Waiting for shops…"). Skeletons, not spinners. */
  busyLabel?: string;
  busy?: boolean;
  accessibilityHint?: string;
}

/** Primary 52 px, rider 64 px, small 40 px (Components board). One primary per screen. */
export function Button({
  label,
  onPress,
  kind = 'primary',
  size = 'default',
  disabled,
  busy,
  busyLabel,
  accessibilityHint,
}: ButtonProps) {
  const app = useAppVariant();
  const height =
    size === 'small' ? sizes.buttonSmall : app === 'rider' ? sizes.buttonRider : sizes.buttonPrimary;
  const l = look[kind];
  const inactive = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!busy }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={onPress}
      hitSlop={height < sizes.minTouch ? (sizes.minTouch - height) / 2 : 0}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          backgroundColor: inactive && kind === 'primary' ? colors.line : l.bg,
          borderColor: l.border ?? 'transparent',
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text variant="subhead" color={inactive && kind === 'primary' ? 'ink3' : l.fg}>
        {busy && busyLabel ? busyLabel : label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    width: '100%',
    minWidth: radii.xl,
  },
});
