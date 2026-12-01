import { colors, radii, spacing } from '@mtaani/tokens';
import { useEffect, useRef } from 'react';
import { Animated, View, type ViewProps } from 'react-native';
import { Button } from './Button';
import { Text } from './Text';

export function Card({ style, ...rest }: ViewProps) {
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.white,
          borderColor: colors.line,
          borderWidth: 1,
          borderRadius: radii.lg,
          padding: 14,
          gap: 10,
        },
        style,
      ]}
    />
  );
}

export function Chip({ label, selected }: { label: string; selected?: boolean }) {
  return (
    <View
      style={{
        height: 36,
        borderRadius: radii.pill,
        paddingHorizontal: 14,
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: selected ? colors.green700 : colors.line,
        backgroundColor: selected ? colors.green100 : colors.white,
      }}
    >
      <Text variant="caption" color={selected ? 'green800' : 'ink'} style={{ fontWeight: '600' }}>
        {label}
      </Text>
    </View>
  );
}

/** Skeletons instead of spinners (states board). */
export function Skeleton({
  height = 16,
  width = '100%' as `${number}%` | number,
}: {
  height?: number;
  width?: `${number}%` | number;
}) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return (
    <Animated.View
      accessibilityLabel="Loading"
      style={{ height, width, borderRadius: radii.sm, backgroundColor: colors.line2, opacity: o }}
    />
  );
}

/** Empty and error states always say what happened and give one next step. */
export function StateMessage({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', gap: spacing[3], padding: spacing[6] }}>
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text color="ink2" style={{ textAlign: 'center' }}>
        {body}
      </Text>
      {actionLabel ? <Button label={actionLabel} onPress={onAction} kind="secondary" /> : null}
    </View>
  );
}

export function Screen({ style, ...rest }: ViewProps) {
  return (
    <View
      {...rest}
      style={[{ flex: 1, backgroundColor: colors.bg, padding: spacing[5], gap: spacing[4] }, style]}
    />
  );
}
