# Mtaani — product & implementation specification

Status 2026-12-01: **Phase 0 built.** Feature slices start after their screens are approved (D-19). Payments are sandbox-only until the escrow/licensing assessment and Safaricom arrangements are resolved (D-17).

| # | Document | What it holds |
|---|---|---|
| 00 | [Decision register](00-decision-register.md) | **Approved decisions** (D-1…D-21), **pilot assumptions**, **legal/Safaricom confirmations**, **items awaiting the owner**, interpretations to confirm, design changes |
| 01 | [Screen register](01-screen-register.md) | Master inventory: 119 designed + 43 pending screens with design and implementation status, dependencies, next-slice design list |
| 02 | [User journeys](02-user-journeys.md) | J1–J15: ordering, quoting, paying, collecting, delivering, refunds, verification, approvals, holds, settlement, float, fraud |
| 03 | [Database requirements](03-database-requirements.md) | Tables, constraints, state machine, ledger chart and posting rules, holds, float, audit, RLS |
| 04 | [API requirements](04-api-requirements.md) | Endpoints and roles, webhooks, events, realtime, jobs, risk rules |
| 05 | [Screen → endpoint map](05-screen-endpoint-map.md) | Data and endpoints for every screen |
| 06 | [Financial workflows](06-financial-workflows.md) | Collection, commission (flat 8%, half up per shop), escrow release, refunds, settlement, holds, float, reconciliation, maker-checker |
| 07 | [Fraud & risk workflows](07-fraud-risk-workflows.md) | Signals, levels and responses, triage, cases, decisions, holds, explain/appeal |
| 08 | [Implementation plan](08-implementation-plan.md) | Gates, Phase 0 delivered, rule enforcement map, slices with acceptance criteria |
| 09 | [Hosting & data protection](09-hosting-data-protection.md) | Frankfurt vs Singapore review, KDPA points for legal review, safeguards, documents to prepare |
| 10 | [Unresolved decisions](10-open-decisions.md) | Business, new, legal and technical decisions still open |

Sources: `docs/Mtaani_Non_Technical_PRD.pdf`; designs in `design/` (mirrored from the design canvas, version 45).
| 11 | [Technical architecture](11-technical-architecture.md) | Components as built, security controls, environments, fonts, CI gates |

Ops runbooks: [`docs/ops/`](../ops/region-benchmark.md).
Architecture decisions: [`docs/adr/`](../adr/0001-repository-structure.md).
