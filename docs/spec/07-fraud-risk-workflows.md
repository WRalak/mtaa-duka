# 7 · Fraud and risk workflows

Applies PRD §5, D-4, D-5, D-6. Screens: A10 (overview), A17 (cases list), A11 (case), A12 (signals), A21 (holds), A16 (approvals), A18 (audit), C37 (explain), CP-11 (appeal, pending design).

## 7.1 Principles
- A score is a reason to look, never proof. The UI never calls anyone a fraudster.
- Only an authorised person can restrict accounts, approve refunds or hold settlements — **except** the three automatic hold triggers in D-4, which are temporary and always go to a person.
- Held money is never released automatically (D-5).
- Severe outcomes need a second approver; nobody approves their own action (D-6).
- People get a fair way to explain (C37) and to appeal.

## 7.2 Signals and rules
Rules are versioned; thresholds and points are config, edited with approval (screen AP-4 pending). Initial set (codes align with the designs; A11 uses R-07 for the refund cluster):

| Code | Signal | Data |
|---|---|---|
| R-01 | Failed STK burst (attempts, distinct numbers, per device) | payment intents |
| R-02 | Shared device across accounts | device fingerprints (T-13) |
| R-03 | Delivery code entered far from the drop pin | delivery attempts |
| R-04 | GPS jump (implied speed) or mock location | rider locations |
| R-05 | Shop–rider pairing concentration | delivery jobs |
| R-06 | Quoted price far above area median | claims vs common-item medians |
| R-07 | Refund cluster (rate vs area, count in window) | refunds |
| R-08 | Payment amount mismatch | M-Pesa transactions |
| R-09 | Duplicate receipt reference | raw callbacks |
| R-10 | Payout detail change shortly before settlement | payout destinations |
| R-11 | Unusual staff actions (refund volume vs own baseline, commission/fee/payout edits, many phone reveals) | audit log |
| R-12 | New account with high-value "not received" claim | refunds, profiles |

## 7.3 Levels and responses
| Level | Meaning (PRD) | System response | Money |
|---|---|---|---|
| ● Low | Nothing unusual | Record only | Not held |
| ▲ Medium | Unusual, may be legitimate | Monitor; optional extra check | Not held |
| ◆ High | Stronger reason for concern | **Extra verification or manual investigation**: refund/payout needs a person's decision before it is paid; alert must be triaged | **Not frozen** (D-4) |
| ■ Critical | Money, account or delivery at serious risk | Urgent escalation; case opened automatically | **Automatic temporary hold** of the specific money at risk **if the risk is credible** (definition: N-1) |

Separately from risk levels, two non-score triggers also hold money automatically: **payout detail changes** (R-10, regardless of level) and **confirmed payment/settlement integrity problems** (R-08, R-09, ledger-vs-balance differences, unknown B2C results).

"High → extra verification" means, concretely: the action the alert relates to (refund approval, payout, verification approval) cannot complete without a staff decision that records the alert was reviewed. Funds stay where they are in the normal flow; nothing is moved to a hold.

## 7.4 Alert triage (A10)
New alert → shown with score, level and reasons (each signal and its points) → staff **dismiss with reason** (feeds rule tuning) or **open/link a case** (A17). Critical alerts open a case automatically. Triage SLAs: N-3.

## 7.5 Case lifecycle (A17 → A11)
`new → assigned → under_investigation → (waiting on shop / customer / rider) → decision_pending_approval → decided → (appealed → appeal_decided) → closed`; `escalated` when past due (N-3).
- **Evidence** (A11): source, what it shows, weight (strong / moderate / context). Context items that may support an innocent explanation must be considered.
- **Signals** (A12): relationship graph (shared device, refund destination, delivered-by), GPS anomalies, payment anomalies.
- **Timeline:** every note, contact, evidence item and status change, written to the audit log.
- **Assignment & escalation:** investigator and reviewer named; overdue → Super admin.

## 7.6 Decisions
| Outcome | Second approver | Effect |
|---|---|---|
| No fraud — clear flags | No | Holds released via A16 (release still needs a checker per D-5/D-6); rule feedback |
| Warning only | No | User told |
| Restrict: refunds need manual review (90 days in design) | Yes | `account_restrictions`; user sees banner (CP-12) |
| Suspend accounts | Yes | Blocks orders/jobs; user told how to appeal |
| Ban & recover funds | Yes | Recovery via approved ledger entries; losses written off by approved entry (`exp_fraud_losses`) |
The user is told the decision in plain language and how to appeal (window shown in A11: 14 days — confirm, N-9).

## 7.7 Holds (A21)
Every hold stores: reason, related account, related transaction, risk event (alert/rule), initiating system policy or administrator, approving administrator (for manual holds and for releases), timestamps (placed, reviewed, released), and investigation outcome. Lifecycle: `held → release_requested → released | kept | converted_to_refund | converted_to_loss`. Each transition after `held` is a maker-checker action in A16. There is no timer that releases money; overdue reviews escalate instead.

## 7.8 Explain and appeal
- **Explain (C37):** when a restriction or review affects a user, they see a neutral message, a reference (REV-) and a due date, and can send text and attachments. Shops and riders need the same (SP-5, RP-9 pending).
- **Appeal:** after a decision; reviewed by someone other than the original investigator (N-9); outcome recorded and audited.

## 7.9 Staff monitoring
R-11 watches staff behaviour from the audit log. Alerts about a staff member are visible to Fraud & Risk and Super admin only, never to the person concerned, and decisions follow the same case process.

## 7.10 Measures (PRD §9)
Payment mismatches, confirmed fraud losses, time to investigate, incorrect flags (dismissed / total), refund abuse — shown on A02 scorecard and A14.

## 7.11 Not decided
N-1 definition of "credible risk" for Critical auto-holds; N-3 triage, case and approval SLAs and escalation chain; N-9 appeal window and reviewer rule; restriction durations; rule thresholds and points for the pilot.
