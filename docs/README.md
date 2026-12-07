# Documentation

Status 2026-12-07: **Phase 0 and Slice A (identity and access) built; independent deployment pipeline ready, no
environment created yet** (A-10, A-11, D-13). Payments are sandbox-only until the escrow/licensing assessment and
Safaricom arrangements are resolved (D-17). Feature slices start after their screens are approved (D-19).

## Named documents

| Document | What it holds |
|---|---|
| [README](../README.md) | What Mtaani is, how to run it |
| [PROJECT_STRUCTURE](architecture/PROJECT_STRUCTURE.md) | The five applications, `shared/`, `supabase/`, and the rules that keep applications independent |
| [SYSTEM_ARCHITECTURE](architecture/SYSTEM_ARCHITECTURE.md) | Components as built, security controls, environments, quality gates |
| [DATABASE_SCHEMA](database/DATABASE_SCHEMA.md) | Tables as built: purpose, relationships, protections; migration rules |
| [API_DOCUMENTATION](api/API_DOCUMENTATION.md) | Contract, conventions, endpoints |
| [AUTHENTICATION_AND_PERMISSIONS](security/AUTHENTICATION_AND_PERMISSIONS.md) | Sign-in, tokens, roles, permissions, maker-checker, RLS |
| [PAYMENT_ARCHITECTURE](payments/PAYMENT_ARCHITECTURE.md) | Collection, commission, escrow release, refunds, settlement, holds, float, reconciliation |
| [FRAUD_AND_RISK](fraud/FRAUD_AND_RISK.md) | Signals, levels, triage, cases, holds, appeals |
| [SECURITY_REQUIREMENTS](security/SECURITY_REQUIREMENTS.md) | Non-negotiables and controls |
| [DEPLOYMENT_GUIDE](operations/DEPLOYMENT_GUIDE.md) | Release, versioning, compatibility, health checks, rollback, set-up |
| [APP_STORE_RELEASE_GUIDE](operations/APP_STORE_RELEASE_GUIDE.md) | Apple requirements and per-app submission checklist |
| [GOOGLE_PLAY_RELEASE_GUIDE](operations/GOOGLE_PLAY_RELEASE_GUIDE.md) | Google Play requirements and per-app submission checklist |
| [ENVIRONMENT_VARIABLES](development/ENVIRONMENT_VARIABLES.md) | Every variable per deployable, secret or public, and where it is stored |
| [TESTING_STRATEGY](development/TESTING_STRATEGY.md) | Test layers, tools, rules, how to run |
| [CHANGELOG](../CHANGELOG.md) | What changed, newest first |
| [DECISION_REGISTER](decisions/DECISION_REGISTER.md) | Approved decisions, pilot assumptions, legal/Safaricom items, owner inputs |
| [Kenyan market requirements](product/kenya-market-requirements.md) | The Kenya brief mapped to what exists, the slice that builds the rest, and what it waits on |

## By section

| Section | Also contains |
|---|---|
| `product/` | [Screen register](product/screen-register.md) · [User journeys](product/user-journeys.md) · [Implementation plan](product/implementation-plan.md) · [PRD (PDF)](product/Mtaani_Non_Technical_PRD.pdf) |
| `database/` | [Database requirements](database/database-requirements.md) (full target design) |
| `api/` | [API requirements](api/api-requirements.md) · [Screen → endpoint map](api/screen-endpoint-map.md) |
| `security/` | [Hosting & data protection](security/hosting-data-protection.md) (region review, KDPA points) |
| `operations/` | [Region benchmark](operations/region-benchmark.md) · [monitoring](../infrastructure/monitoring/README.md) |
| `decisions/` | [Open decisions](decisions/open-decisions.md) · ADRs [0001](decisions/adr/0001-repository-structure.md), [0002](decisions/adr/0002-structure-to-brief.md), [0003](decisions/adr/0003-independent-deployment.md), [0004](decisions/adr/0004-five-top-level-applications.md) · reviews: [architecture inspection](decisions/reviews/2026-12-07-architecture-inspection.md), [deployment proposal](decisions/reviews/2026-12-07-deployment-architecture-proposal.md), [five-app restructure plan](decisions/reviews/2026-12-07-five-app-restructure-plan.md), [production-readiness assessment](decisions/reviews/2026-12-07-production-readiness-assessment.md) |

Designs (source of truth for appearance): [`docs/design/`](design/README.md).
