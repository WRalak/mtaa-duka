import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from './Text';
import { useAppVariant } from './AppVariant';

/**
 * `.otp` code boxes (C04 6-digit, R24 larger for riders, R14 4-digit delivery code).
 * One hidden input drives the boxes so SMS auto-fill works (`oneTimeCode` / `sms-otp`).
 */
export function Otp({ length = 6, onComplete, accessibilityLabel = 'Verification code' }: { length?: number; onComplete: (code: string) => void; accessibilityLabel?: string }) {
  const [code, setCode] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const rider = useAppVariant() === 'rider';
  return (
    <Pressable onPress={() => input.current?.focus()} accessibilityLabel={accessibilityLabel} className="flex-row gap-[10px]">
      {Array.from({ length }, (_, i) => (
        <View key={i} className={`items-center justify-center rounded-[12px] border-[1.5px] bg-white ${rider ? 'h-[60px] w-[44px]' : 'h-14 w-[46px]'} ${i === code.length ? 'border-green-700' : 'border-line'}`}>
          <Text variant="heading" weight={800} style={{ fontSize: rider ? 26 : 22 }}>{code[i] ?? ''}</Text>
        </View>
      ))}
      <TextInput
        ref={input}
        testID="otp-input"
        value={code}
        onChangeText={(t) => {
          const digits = t.replace(/\D/g, '').slice(0, length);
          setCode(digits);
          if (digits.length === length) onComplete(digits);
        }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus
        className="absolute h-px w-px opacity-0"
      />
    </Pressable>
  );
}
