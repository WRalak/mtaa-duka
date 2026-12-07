import { normaliseKenyanPhone } from '@mtaani/shared-utils';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Badge } from './Badge';
import { Field } from './Field';
import { Text } from './Text';

const INVALID = 'That doesn’t look like a Kenyan mobile number. It should start with 7 or 1.';

/**
 * C03 / R23 phone field: +254 locked; accepts 07…, 01…, 7… and strips spaces. Reports E.164 or null.
 * Validation shows on blur, as on the design.
 */
export function PhoneInput({ label = 'Phone number', hint = 'Safaricom, Airtel or Telkom numbers work.', onChangeE164 }: { label?: string; hint?: string; onChangeE164: (e164: string | null) => void }) {
  const [text, setText] = useState('');
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const e164 = normaliseKenyanPhone(text);
  const invalid = touched && text.length > 0 && !e164;
  return (
    <Field label={label} hint={hint} error={invalid ? INVALID : null}>
      <View className={`h-[52px] flex-row items-center gap-[10px] rounded-[14px] border-[1.5px] bg-white px-4 ${invalid ? 'border-err' : focused ? 'border-green-700' : 'border-line'}`}>
        <Badge label="KE" />
        <Text variant="subhead">+254</Text>
        <View className="h-6 w-px bg-line" />
        <TextInput
          accessibilityLabel={label}
          value={text}
          onChangeText={(t) => { setText(t); onChangeE164(normaliseKenyanPhone(t)); }}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); setTouched(true); }}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel"
          placeholder="712 345 678"
          placeholderTextColor="#5B6A63"
          className="flex-1 text-[18px] tracking-[0.72px] text-ink"
        />
      </View>
    </Field>
  );
}
