/**
 * What Mtaani keeps after an account is deleted, and why (B-14). Shown on CP-13 and recorded on each completed
 * deletion. Periods are NOT decided: docs/legal/DATA_RETENTION.md proposes them for Kenyan counsel. Until counsel
 * confirms, the app says the period is set by law and being confirmed — it never states a guessed period.
 */
export const PERIOD_PENDING = 'Period set by law — awaiting legal confirmation';

export const RETAINED_AFTER_DELETION = [
  { category: 'payments', label: 'Payment, refund and payout records', why: 'Tax and financial record-keeping', period: PERIOD_PENDING },
  { category: 'fraud', label: 'Fraud, risk and security records', why: 'Preventing and investigating fraud', period: PERIOD_PENDING },
  { category: 'disputes', label: 'Disputes and complaints', why: 'Until the matter and any appeal are closed', period: PERIOD_PENDING },
  { category: 'consents', label: 'What you agreed to, and when', why: 'Evidence of consent', period: PERIOD_PENDING },
  { category: 'audit', label: 'Security log of account actions', why: 'Security and accountability', period: PERIOD_PENDING },
] as const;

/** Deleted or anonymised when the deletion completes. */
export const ERASED_ON_DELETION = ['Phone number and name', 'App settings', 'Saved location for "tell me when it opens"', 'Roles and sign-in access'] as const;
