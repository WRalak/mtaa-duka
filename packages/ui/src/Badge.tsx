import { risk } from '@mtaani/tokens';
import type { RiskLevel } from '@mtaani/types';
import { Text, View } from 'react-native';

/** `.bdg` tones: ok, wn, ee, nf, nu. */
const tones = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  err: 'bg-err-bg text-err',
  info: 'bg-info-bg text-info',
  neutral: 'bg-[#EEEBE3] text-ink-2',
} as const;

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: keyof typeof tones }) {
  const [bg, fg] = tones[tone].split(' ');
  return (
    <View className={`h-[22px] self-start flex-row items-center rounded-[6px] px-2 ${bg}`}>
      <Text className={`text-[11px] font-bold tracking-[0.22px] ${fg}`}>{label}</Text>
    </View>
  );
}

/** Shape + word, never colour alone; Critical is the only solid fill. Staff-facing only. */
export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const r = risk[level];
  return (
    <View accessibilityLabel={`${r.label} risk`} className="h-[22px] self-start flex-row items-center rounded-[6px] px-2" style={{ backgroundColor: r.bg }}>
      <Text className="text-[11px] font-bold" style={{ color: r.fg }}>{`${r.shape} ${r.label}${score !== undefined ? ` · ${score}` : ''}`}</Text>
    </View>
  );
}
