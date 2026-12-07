import { risk } from '@mtaani/design-system';
import type { RiskLevel } from '@mtaani/types';

const tones = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  err: 'bg-err-bg text-err',
  info: 'bg-info-bg text-info',
  neutral: 'bg-line-2 text-ink-2',
} as const;

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof tones;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

/** Risk is always shape + word (+ colour); never colour alone. Critical is the only solid fill. */
export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  const r = risk[level];
  return (
    <span
      className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-bold"
      style={{ background: r.bg, color: r.fg }}
    >
      <span aria-hidden="true">{r.shape}</span>
      {r.label}
      {score !== undefined ? ` · ${score}` : ''}
    </span>
  );
}
