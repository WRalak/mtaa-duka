import type { HoldTrigger } from '@mtaani/schemas';

/**
 * Automatic hold policy (decision D-16). A hold may be placed automatically ONLY when verified evidence
 * shows one of five conditions. A risk score — however high — is never sufficient on its own.
 * Holds never expire or release automatically (D-5); release is always a maker-checker decision.
 */

export type AutoHoldCondition = Exclude<HoldTrigger, 'manual'>;

export type EvidenceKind =
  | 'provider_record_conflict' // payment-provider record conflicts with ours (callback, reference, settlement)
  | 'duplicate_processing'
  | 'unauthorised_access' // confirmed sign-in / session not by the account holder
  | 'account_takeover'
  | 'impersonation'
  | 'payout_destination_changed'
  | 'shared_identity' // same ID / device / payout number across accounts
  | 'linked_transactions' // transactions tied together by provider or ledger records
  | 'legal_instruction_document';

export interface Evidence {
  kind: EvidenceKind;
  /** True only when a person or an authoritative record has confirmed it (not a model inference). */
  verified: boolean;
  /** Pointer to where the evidence lives (receipt number, case evidence id, document id…). */
  ref: string;
}

export interface AutoHoldRequest {
  condition: AutoHoldCondition;
  evidence: readonly Evidence[];
  /** Exact transaction or payout to hold. Account-wide holds need a stated necessity. */
  transactionRef: string | null;
  accountWideJustification?: string;
  riskRuleRef: string;
  /** Present for context only. It is never used to grant a hold. */
  riskScore?: number;
}

export type AutoHoldDecision =
  | { allowed: true; scope: 'transaction' | 'account'; notify: readonly ['fraud_investigator'] }
  | { allowed: false; reason: string };

const kindsFor: Record<AutoHoldCondition, readonly EvidenceKind[]> = {
  payment_integrity_failure: ['provider_record_conflict', 'duplicate_processing'],
  account_compromise: ['unauthorised_access', 'account_takeover'],
  payout_destination_compromise: ['account_takeover', 'impersonation', 'unauthorised_access'],
  coordinated_fraud: ['shared_identity', 'linked_transactions'],
  legal_instruction: ['legal_instruction_document'],
};

export function evaluateAutoHold(req: AutoHoldRequest): AutoHoldDecision {
  if (!req.riskRuleRef) return { allowed: false, reason: 'A risk-rule reference is required.' };
  const verified = req.evidence.filter((e) => e.verified && e.ref);
  const relevant = verified.filter((e) => kindsFor[req.condition].includes(e.kind));
  if (relevant.length === 0) {
    return {
      allowed: false,
      reason: `No verified evidence of ${req.condition}. A risk score alone never holds money.`,
    };
  }
  if (
    req.condition === 'payout_destination_compromise' &&
    !verified.some((e) => e.kind === 'payout_destination_changed')
  ) {
    return {
      allowed: false,
      reason: 'Destination compromise needs the payout change itself plus evidence of takeover.',
    };
  }
  if (req.condition === 'coordinated_fraud') {
    const independentRefs = new Set(relevant.map((e) => e.ref));
    if (independentRefs.size < 2) {
      return { allowed: false, reason: 'Coordinated fraud needs multiple independent verified signals.' };
    }
  }
  if (req.transactionRef) return { allowed: true, scope: 'transaction', notify: ['fraud_investigator'] };
  if (req.accountWideJustification && req.accountWideJustification.trim().length >= 10) {
    return { allowed: true, scope: 'account', notify: ['fraud_investigator'] };
  }
  return {
    allowed: false,
    reason: 'Hold only the affected transaction or payout, or state why the whole account is needed.',
  };
}

/** There is no automatic release path. Kept as an explicit constant so tests and reviewers can assert it. */
export const HOLDS_RELEASE_AUTOMATICALLY = false as const;
