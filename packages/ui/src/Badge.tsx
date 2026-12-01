import { colors, risk } from '@mtaani/tokens';
import type { RiskLevel } from '@mtaani/schemas';
import { View } from 'react-native';
import { Text } from './Text';

const tones = {
  ok: { bg: colors.okBg, fg: 'ok' },
  warn: { bg: colors.warnBg, fg: 'warn' },
  err: { bg: colors.errBg, fg: 'err' },
  info: { bg: colors.infoBg, fg: 'info' },
  neutral: { bg: colors.line2, fg: 'ink2' },
} as const;

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: keyof typeof tones }) {
  const t = tones[tone];
  return (
    <View
      style={{
        backgroundColor: t.bg,
        borderRadius: 999,
        paddingHorizontal: 10,
        height: 24,
        justifyContent: 'center',
        alignSelf: 'flex-start',
      }}
    >
      <Text variant="small" color={t.fg} style={{ fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}

/** Shape + word, never colour alone. Used in staff-facing views only; customers never see risk labels. */
export function RiskBadge({ level }: { level: RiskLevel }) {
  const r = risk[level];
  return (
    <View
      accessibilityLabel={`${r.label} risk`}
      style={{
        backgroundColor: r.bg,
        borderRadius: 999,
        paddingHorizontal: 10,
        height: 24,
        justifyContent: 'center',
        alignSelf: 'flex-start',
      }}
    >
      <Text variant="small" style={{ color: r.fg, fontWeight: '700' }}>{`${r.shape} ${r.label}`}</Text>
    </View>
  );
}
