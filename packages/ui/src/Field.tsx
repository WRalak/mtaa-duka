import { forwardRef, useState, type ComponentRef } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { Text } from './Text';

/** `.fld` label + `.hint` (or `.hint.e` error). */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: React.ReactNode }) {
  return (
    <View className="gap-[6px]">
      <Text variant="caption" color="ink2" weight={600}>{label}</Text>
      {children}
      {error ? <Text variant="small" color="err" weight={600}>{error}</Text> : hint ? <Text variant="small" color="ink3">{hint}</Text> : null}
    </View>
  );
}

/** `.in` input: 52 px, 14 px corners, 1.5 px border; green when focused, red on error. */
export const Input = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { invalid?: boolean }>(function Input({ invalid, onFocus, onBlur, ...rest }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      ref={ref}
      {...rest}
      onFocus={(e) => { setFocused(true); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      placeholderTextColor="#5B6A63"
      className={`h-[52px] w-full rounded-[14px] border-[1.5px] bg-white px-4 text-[16px] text-ink ${invalid ? 'border-err' : focused ? 'border-green-700' : 'border-line'}`}
    />
  );
});
