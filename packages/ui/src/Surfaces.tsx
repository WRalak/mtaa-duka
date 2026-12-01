import { useEffect, useRef } from 'react';
import { Animated, Pressable, Text as RNText, View, type ViewProps } from 'react-native';
import { Button } from './Button';
import { Text } from './Text';

/** `.card` (+ `.g` green tint, `.sel` selected, `.dim`). */
export function Card({ tone = 'default', className = '', ...rest }: ViewProps & { tone?: 'default' | 'green' | 'selected' | 'dim'; className?: string }) {
  const t = { default: 'bg-white border border-line p-[14px]', green: 'bg-green-50 border border-green-200 p-[14px]', selected: 'bg-white border-2 border-green-700 p-[13px]', dim: 'bg-[#FAF9F5] border border-line p-[14px]' }[tone];
  return <View {...rest} className={`rounded-lg gap-[10px] ${t} ${className}`} />;
}

/** `.chip` — selected chips are solid Soko Green. */
export function Chip({ label, selected, small, onPress }: { label: string; selected?: boolean; small?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      className={`flex-row items-center rounded-pill border ${small ? 'h-[30px] px-[10px]' : 'h-9 px-[14px]'} ${selected ? 'bg-green-700 border-green-700' : 'bg-white border-line'}`}
    >
      <RNText className={`${small ? 'text-[12px]' : 'text-[14px]'} font-semibold ${selected ? 'text-white' : 'text-ink'}`}>{label}</RNText>
    </Pressable>
  );
}

/** `.sk` skeleton — skeletons instead of spinners (states board). */
export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: `${number}%` | number }) {
  const o = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.55, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View accessibilityLabel="Loading" className="rounded-sm bg-[#E8E4DA]" style={{ height, width, opacity: o }} />;
}

/** Empty and error states always say what happened and give one next step. */
export function StateMessage({ title, body, actionLabel, onAction }: { title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View className="items-center gap-3 p-6">
      <Text variant="heading" style={{ textAlign: 'center' }}>{title}</Text>
      <Text color="ink2" style={{ textAlign: 'center' }}>{body}</Text>
      {actionLabel ? <Button label={actionLabel} onPress={onAction} kind="secondary" /> : null}
    </View>
  );
}
export const EmptyState = StateMessage;
export const ErrorState = StateMessage;

export function Screen({ className = '', ...rest }: ViewProps & { className?: string }) {
  return <View {...rest} className={`flex-1 bg-bg px-5 py-4 gap-[14px] ${className}`} />;
}
