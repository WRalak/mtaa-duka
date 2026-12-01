# Mtaani — implementation plan (for approval)

Prepared 2026-12-01 from the PRD (`docs/Mtaani_Non_Technical_PRD.pdf`) and the 104 design frames (`design/`). **No application code has been written.** Implementation starts once this is approved and the blocking decisions in `06-open-decisions.md` are answered.

| Doc | Contents |
|---|---|
| [01-implementation-plan.md](01-implementation-plan.md) | Guiding decisions, realtime choice, monorepo layout, rule → enforcement map, phases & slices A–I with acceptance criteria, security & testing |
| [02-database-schema.md](02-database-schema.md) | ERD, tables & constraints, order state machine, ledger chart of accounts & posting rules, seeded pilot config, RLS approach |
| [03-api-contract.md](03-api-contract.md) | Conventions, endpoints with roles, webhooks, domain events, Realtime topics, Socket.IO, BullMQ jobs, risk rules |
| [04-screen-endpoint-map.md](04-screen-endpoint-map.md) | All 104 screens → data → endpoints → slice |
| [05-design-gaps.md](05-design-gaps.md) | Missing screens and states, design inconsistencies |
| [06-open-decisions.md](06-open-decisions.md) | Business (PRD §10 and derived) and technical decisions needed |

Sources were not in the repository when work began; the PRD and a full export of both design canvases were added under `docs/` and `design/` so every future change is reviewed against a fixed copy.
