/**
 * B2C float level (decision D-18). Pilot thresholds are configuration, not constants:
 * warning below 30% of forecast 7-day payouts; critical below 15%, or when the float cannot cover the
 * next 48 hours of approved payouts.
 */
export interface FloatThresholds {
  warningPctOf7d: number;
  criticalPctOf7d: number;
}

export const pilotFloatThresholds: FloatThresholds = { warningPctOf7d: 30, criticalPctOf7d: 15 };

export interface FloatInput {
  balanceKsh: number;
  forecast7dKsh: number;
  approvedNext48hKsh: number;
}

export interface FloatAssessment {
  level: 'ok' | 'warning' | 'critical';
  coverPctOf7d: number | null;
  shortfall48hKsh: number;
  reasons: string[];
}

export function assessFloat(input: FloatInput, t: FloatThresholds = pilotFloatThresholds): FloatAssessment {
  const { balanceKsh, forecast7dKsh, approvedNext48hKsh } = input;
  for (const [k, v] of Object.entries(input)) {
    if (!Number.isSafeInteger(v) || v < 0) throw new Error(`${k} must be a non-negative whole number`);
  }
  const coverPctOf7d = forecast7dKsh > 0 ? (balanceKsh / forecast7dKsh) * 100 : null;
  const shortfall48hKsh = Math.max(0, approvedNext48hKsh - balanceKsh);
  const reasons: string[] = [];
  if (shortfall48hKsh > 0) reasons.push('cannot cover the next 48 hours of approved payouts');
  if (coverPctOf7d !== null && coverPctOf7d < t.criticalPctOf7d)
    reasons.push(`below ${t.criticalPctOf7d}% of forecast 7-day payouts`);
  if (reasons.length) return { level: 'critical', coverPctOf7d, shortfall48hKsh, reasons };
  if (coverPctOf7d !== null && coverPctOf7d < t.warningPctOf7d) {
    return {
      level: 'warning',
      coverPctOf7d,
      shortfall48hKsh,
      reasons: [`below ${t.warningPctOf7d}% of forecast 7-day payouts`],
    };
  }
  return { level: 'ok', coverPctOf7d, shortfall48hKsh, reasons };
}
