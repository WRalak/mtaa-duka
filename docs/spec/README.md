# Mtaani — product & implementation specification

Status 2026-12-01: **direction approved; full implementation not started.** Implementation begins on the owner's go-ahead once the gates in `08-implementation-plan.md` §8.0 are cleared.

| # | Document | What it holds |
|---|---|---|
| 00 | [Decisions log](00-decisions-log.md) | Approved decisions D-1…D-15 and the design changes made to apply them |
| 01 | [Screen register](01-screen-register.md) | **Final inventory: 110 designed screens** (C01–C41, S01–S26, R01–R22, A01–A21), pending screens, states, inconsistency status |
| 02 | [User journeys](02-user-journeys.md) | J1–J15: ordering, quoting, paying, collecting, delivering, refunds, verification, approvals, holds, settlement, float, fraud |
| 03 | [Database requirements](03-database-requirements.md) | Tables, constraints, state machine, ledger chart and posting rules, holds, float, audit, RLS |
| 04 | [API requirements](04-api-requirements.md) | Endpoints and roles, webhooks, events, realtime, jobs, risk rules |
| 05 | [Screen → endpoint map](05-screen-endpoint-map.md) | Data and endpoints for every screen |
| 06 | [Financial workflows](06-financial-workflows.md) | Collection, commission (flat 8%, half up per shop), escrow release, refunds, settlement, holds, float, reconciliation, maker-checker |
| 07 | [Fraud & risk workflows](07-fraud-risk-workflows.md) | Signals, levels and responses, triage, cases, decisions, holds, explain/appeal |
| 08 | [Implementation plan](08-implementation-plan.md) | Gates, monorepo, rule enforcement map, phases and slices with acceptance criteria |
| 09 | [Hosting & data protection](09-hosting-data-protection.md) | Frankfurt vs Singapore review, KDPA points for legal review, safeguards, documents to prepare |
| 10 | [Unresolved decisions](10-open-decisions.md) | Business, new, legal and technical decisions still open |

Sources: `docs/Mtaani_Non_Technical_PRD.pdf`; designs in `design/` (mirrored from the design canvas, version 45).
