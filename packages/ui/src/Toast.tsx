import { View } from 'react-native';
import { Text } from './Text';

/** `.toast` inline message: ok / warn / err / info / green tint, with a short title in bold. */
const tones = {
  ok: { box: 'bg-ok-bg', fg: 'ok', icon: '✓' },
  warn: { box: 'bg-warn-bg', fg: 'warn', icon: '!' },
  err: { box: 'bg-err-bg', fg: 'err', icon: '×' },
  info: { box: 'bg-info-bg', fg: 'info', icon: 'i' },
  green: { box: 'bg-green-50', fg: 'green800', icon: '•' },
} as const;

export function Toast({ tone, title, body }: { tone: keyof typeof tones; title?: string; body: string }) {
  const t = tones[tone];
  return (
    <View accessibilityRole="alert" className={`flex-row items-start gap-[10px] rounded-[12px] px-[14px] py-3 ${t.box}`}>
      <Text variant="caption" color={t.fg} weight={700}>{t.icon}</Text>
      <Text variant="caption" color={t.fg} style={{ flex: 1 }}>
        {title ? <Text variant="caption" color={t.fg} weight={700}>{title} </Text> : null}
        {body}
      </Text>
    </View>
  );
}
