import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Button } from '../Button';
import { PhoneInput } from '../PhoneInput';
import { Text } from '../Text';
import { Toast } from '../Toast';

/**
 * C03 / R23 / shop sign-in: phone number, Terms and Privacy consent, "Send code".
 * Terms and Privacy links open the published URLs once legal supplies them (B-18); until then they are plain text.
 */
export function PhoneEntry({ title, intro, termsUrl, privacyUrl, onSend }: {
  title: string;
  intro: string;
  termsUrl?: string;
  privacyUrl?: string;
  onSend: (phoneE164: string) => Promise<{ error?: string }>;
}) {
  const [phone, setPhone] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = (label: string, url?: string) => (
    <Text color="green700" weight={700} onPress={url ? () => void Linking.openURL(url) : undefined}>{label}</Text>
  );
  return (
    <ScrollView contentContainerClassName="flex-grow gap-[14px] bg-bg px-5 py-6" keyboardShouldPersistTaps="handled">
      <Text variant="title">{title}</Text>
      <Text color="ink2">{intro}</Text>
      <PhoneInput onChangeE164={setPhone} />
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agreed }} onPress={() => setAgreed((a) => !a)} className="flex-row items-start gap-3">
        <View className={`mt-[2px] h-[22px] w-[22px] items-center justify-center rounded-[6px] border-[1.5px] ${agreed ? 'border-green-700 bg-green-700' : 'border-line bg-white'}`}>
          {agreed ? <Text color="white" weight={800}>✓</Text> : null}
        </View>
        <Text color="ink2" className="flex-1">
          I agree to Mtaani’s {link('Terms', termsUrl)} and {link('Privacy Policy', privacyUrl)}.
        </Text>
      </Pressable>
      {error ? <Toast tone="err" body={error} /> : null}
      <View className="flex-1" />
      <Button
        label="Send code"
        busy={busy}
        busyLabel="Sending…"
        disabled={!phone || !agreed}
        onPress={async () => {
          if (!phone) return;
          setBusy(true);
          setError(null);
          const r = await onSend(phone);
          setBusy(false);
          if (r.error) setError(r.error);
        }}
      />
    </ScrollView>
  );
}
