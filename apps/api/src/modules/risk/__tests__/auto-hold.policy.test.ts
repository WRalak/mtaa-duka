import { describe, expect, it } from 'vitest';
import { evaluateAutoHold, HOLDS_RELEASE_AUTOMATICALLY } from '../auto-hold.policy';

const base = { riskRuleRef: 'R-07', transactionRef: 'RF-3310' };

describe('automatic holds need verified evidence (D-16)', () => {
  it('a risk score alone never holds money', () => {
    const r = evaluateAutoHold({ ...base, condition: 'coordinated_fraud', evidence: [], riskScore: 99 });
    expect(r.allowed).toBe(false);
  });

  it('unverified evidence does not count', () => {
    const r = evaluateAutoHold({
      ...base,
      condition: 'payment_integrity_failure',
      evidence: [{ kind: 'provider_record_conflict', verified: false, ref: 'P-3390' }],
    });
    expect(r.allowed).toBe(false);
  });

  it('confirmed payment integrity failure holds only the transaction', () => {
    const r = evaluateAutoHold({
      ...base,
      condition: 'payment_integrity_failure',
      evidence: [{ kind: 'provider_record_conflict', verified: true, ref: 'statement:2026-11-30:line-41' }],
    });
    expect(r).toEqual({ allowed: true, scope: 'transaction', notify: ['fraud_investigator'] });
  });

  it('coordinated fraud needs multiple independent verified signals', () => {
    const one = [{ kind: 'shared_identity' as const, verified: true, ref: 'device:D-7731' }];
    expect(evaluateAutoHold({ ...base, condition: 'coordinated_fraud', evidence: one }).allowed).toBe(false);
    const two = [...one, { kind: 'linked_transactions' as const, verified: true, ref: 'b2c:2547•••00220' }];
    expect(evaluateAutoHold({ ...base, condition: 'coordinated_fraud', evidence: two }).allowed).toBe(true);
  });

  it('a payout number change alone is not destination compromise', () => {
    const change = { kind: 'payout_destination_changed' as const, verified: true, ref: 'PD-0912' };
    expect(
      evaluateAutoHold({ ...base, condition: 'payout_destination_compromise', evidence: [change] }).allowed,
    ).toBe(false);
    const takeover = { kind: 'account_takeover' as const, verified: true, ref: 'case:FR-1201:ev-3' };
    expect(
      evaluateAutoHold({ ...base, condition: 'payout_destination_compromise', evidence: [change, takeover] })
        .allowed,
    ).toBe(true);
  });

  it('account-wide holds need a stated necessity', () => {
    const ev = [{ kind: 'unauthorised_access' as const, verified: true, ref: 'auth:session:91' }];
    expect(
      evaluateAutoHold({
        riskRuleRef: 'R-11',
        transactionRef: null,
        condition: 'account_compromise',
        evidence: ev,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAutoHold({
        riskRuleRef: 'R-11',
        transactionRef: null,
        condition: 'account_compromise',
        evidence: ev,
        accountWideJustification: 'Attacker controls the payout number and every pending payout.',
      }),
    ).toMatchObject({ allowed: true, scope: 'account' });
  });

  it('requires a risk-rule reference', () => {
    const ev = [{ kind: 'legal_instruction_document' as const, verified: true, ref: 'doc:court-order-12' }];
    expect(
      evaluateAutoHold({
        riskRuleRef: '',
        transactionRef: 'P-1',
        condition: 'legal_instruction',
        evidence: ev,
      }).allowed,
    ).toBe(false);
  });

  it('holds never release automatically', () => {
    expect(HOLDS_RELEASE_AUTOMATICALLY).toBe(false);
  });
});
