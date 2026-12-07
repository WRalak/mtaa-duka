import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, PhoneInput, Text, Toast } from '@mtaani/design-system/native';

/**
 * C03 / R23 / shop sign-in: phone number, Terms and Privacy consent, "Send code".
 * Terms and Privacy open the in-app reader (CP-14), which shows the current text from the server — a draft until counsel approves it (B-18).
 */
export function PhoneEntry({ title, intro, onOpenLegal, onSend }: {
  title: string;
  intro: string;
  onOpenLegal: (id: 'terms' | 'privacy') => void;
  onSend: (phoneE164: string) => Promise<{ error?: string }>;
}) {
  const [phone, setPhone] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const link = (label: string, id: 'terms' | 'privacy') => (
    <Text color="green700" weight={700} accessibilityRole="link" onPress={() => onOpenLegal(id)}>{label}</Text>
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
          I agree to Mtaani’s {link('Terms', 'terms')} and {link('Privacy Policy', 'privacy')}.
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
