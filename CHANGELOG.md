# Changelog

Repository-level history. Each application also has its own version (`<app>/package.json`) and release tags
(`backend@x.y.z`, `admin@x.y.z`, `customer@x.y.z`, `shop@x.y.z`, `rider@x.y.z`); nothing has been
released to production yet (D-13, D-17). Format: newest first; dates are when work landed on the development branch.

## 2026-12-07 — Contribution-margin rates from environment variables (M-1a)

### Added
- Backend `CM_*` environment variables for M-Pesa collection and payout charges, SMS unit cost and other per-order
  provider fees, with source, effective date and provisional/verified status. Validated at start-up; server-only.
- `backend/src/modules/reporting/`: decimal-safe contribution-margin calculator (per order, %, category with
  apportioned shared costs, service area). Missing rates and pending rider pay (B-7) mark margins incomplete and name
  what is missing; nothing is assumed to be zero. 14 tests.

## 2026-12-07 — Slice B designs (awaiting approval) and reporting definition

### Added
- **Slice B design frames, awaiting approval (not implemented):** S31 join a shop (SP-1); S32–S34 application in
  review, changes requested, not approved (SP-2); S35–S36 staff permissions and invitations (SP-7); S37 document
  expiry and re-upload (SP-8); R29–R30 rider application states (RP-2); A30 admin shops list (AP-1). Review pack and
  2× screenshots: `docs/design/slice-b-design-review.md`, `docs/design/previews/slice-b/`. No existing frame changed.
- **Contribution margin (M-1):** owner's definition and a transparent, configurable method per order, %, category and
  service area — `docs/product/contribution-margin.md`. Owner confirmed M-1a–M-1e (rates from actual charges with
  source and effective dates, full delivery and service fees as revenue net of government taxes, apportioned category
  costs, rider pay pending B-7). Rate inputs not supplied yet; reporting is Slice I.

### Changed
- Decision register §0.11 (M-1…M-7): Roysambu stays proposed, entity name and WhatsApp stay configurable, Kiswahili
  stays disabled until reviewed translations exist, and the 30-day grace period is not legal approval of retention.
- Open decisions N-21 resolved; N-22…N-26 added for Slice B rules shown as placeholders.

## 2026-12-07 — P1: accounts, service areas, legal drafts, mandatory updates

### Added
- **Service areas (B-1, A-8):** Nairobi as pilot city; neighbourhood polygons (GeoJSON, validated) managed in admin
  `/neighbourhoods` with maker-checker activation and live changes; coverage check; C06 with waitlist and SMS when an
  area opens. No boundary is seeded or active (X-4).
- **Account deletion and export (B-14):** all three apps, 30-day cancellable grace period, scheduled erasure on the
  API, kept categories with restricted access, JSON export, admin privacy requests page. Retention periods proposed
  for counsel in `docs/legal/DATA_RETENTION.md` (X-1).
- **Terms and Privacy drafts (B-18):** `shared/legal`, served at `/v1/public/legal/:id`, in-app reader with a draft
  banner; entity name configurable and shown as pending (X-2, X-3).
- **Mandatory updates (H-8):** per-app, per-platform policies (admin `/releases`, approval required),
  `/v1/public/app-release`, update screens and optional-update sheet in all three apps.
- Design frames C44–C49, S27–S30, R25–R28, A27–A29 (awaiting approval).
### Changed
- The version gate reads `app_release_policies` instead of `clients.min_supported`.
- Sign-up Terms/Privacy links open the in-app reader; `EXPO_PUBLIC_TERMS_URL` / `EXPO_PUBLIC_PRIVACY_URL` removed.
- Shop and rider profile tabs gain account rows (privacy, legal, log out) until S21 / R19 are built.

## 2026-12-07 — P0: production-readiness groundwork

### Fixed
- Approvals inbox (`GET /v1/admin/approvals`) showed at most 50 requests with no next page and filtered by action
  after the limit; now keyset-paginated with `nextCursor`, filter in SQL.
- CI workflows on GitHub, failing since PR #1: no `origin/main` assumption, database for mobile verify, CI Postgres
  without a password.
### Security
- Removed unused mobile permissions; background location, camera, storage and overlay permissions blocked; tests.
- `security.yml`: dependency audit, CodeQL, gitleaks; Trivy image scan before deploy; Dependabot.
- Patched dev dependencies (`ws`, `esbuild`, `glob`, `minimatch`); hardened container run stages.
- Component gallery (`app/dev.tsx`) unreachable in production mobile builds.
### Added
- Outbound HTTP policy (`backend/src/integrations/http`) used by SMS and Supabase Auth admin.
- `docs/operations/APP_STORE_RELEASE_GUIDE.md`, `GOOGLE_PLAY_RELEASE_GUIDE.md`; assessment §9 (P0 progress).

## 2026-12-07 — Five top-level applications (Q-10, ADR 0004)

### Changed
- The five applications are top-level folders: `customer/`, `shop/`, `rider/`, `admin/`, `backend/` (were
  `apps/customer-mobile`, `apps/shop-mobile`, `apps/rider-mobile`, `apps/admin-web`, `apps/api`). Packages renamed
  `@mtaani/customer`, `@mtaani/shop`, `@mtaani/rider`, `@mtaani/admin`, `@mtaani/backend`.
- The worker is part of the backend: `backend/src/worker.ts` and `backend/src/jobs`, `pnpm dev:worker`. One image
  (`mtaani-backend`) runs as the API service and, with `node dist/worker.js`, as the worker service; `deploy-backend.yml`
  deploys both with the same digest; tag `backend@x.y.z` replaces `api@` and `worker@`. The worker keeps its own
  smaller configuration and Render env group.
- `packages/*` → `shared/*` (`@mtaani/shared-utils` → `@mtaani/utils`, `@mtaani/supabase` → `@mtaani/supabase-client`);
  `infrastructure/supabase` → `supabase/`; `design/` → `docs/design/`.
- **pnpm workspaces again** (supersedes Q-9): `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `workspace:*`, `pnpm install
  --frozen-lockfile` in CI and images; EAS builds use pnpm 10.28.0.
- Workflows renamed `deploy-{customer,shop,rider,admin,backend,database}.yml`; Render services
  `mtaani-backend-api-<env>` and `mtaani-backend-worker-<env>`.
- Root scripts `pnpm dev:backend`, `dev:worker`, `dev:admin`, `dev:customer`, `dev:shop`, `dev:rider`.
### Added
- Lint: an application never imports another application; worker code never loads the HTTP API.

## 2026-12-07 — npm and local development

### Changed
- **npm workspaces replace pnpm** (Q-9): `package-lock.json`, `npm ci` in CI and Docker images, `npm run <script> -w <workspace>`.
### Added
- VS Code tasks, debug configurations and recommended extensions; `npm run setup:env`, `db:up`, `db:down`, `db:reset`.
### Fixed
- API and worker `dev` scripts now read their `.env`; blank template values count as not set.
- A Redis outage no longer crashes the API: readiness reports `redis: fail`, the process keeps retrying.

## 2026-12-07 — Structure and independent deployment (Q-1…Q-8, H-1…H-10)

### Added
- Per-app deployment: `deploy-api`, `deploy-worker`, `deploy-admin`, `build-{customer,shop,rider}-mobile` and
  `database-migrations` workflows, each triggered only by its own app and packages; staging on merge, production by
  tag or dispatch with second-person approval; same image promoted from staging; rollback by previous tag.
- Container images for API, worker and admin (non-root, health-checked); Render Blueprint; monitoring and alert list.
- API: `/health/live`, `/health/ready` with release info and draining on shutdown; `X-Mtaani-Version`; minimum app
  version gate (426, off until configured); Swagger UI at `/docs` outside production; Sentry (EU) with PII scrubbing.
- Worker: Redis heartbeat, Sentry, graceful stop.
- Admin: runtime server-side configuration, nonce CSP, `/api/health`, Sentry, Playwright smoke tests.
- Mobile: environment-specific app ids and names, EAS profiles and channels, fingerprint runtime versions,
  `X-Client` header, Jest + React Native Testing Library tests, Maestro sign-in flows.
- Packages `permissions`, `constants`, `auth`; CI checks for import boundaries, client bundle secrets, workflow
  trigger paths, migration rules, OpenAPI drift and breaking changes.
- Docs: the 14 named documents, ADR 0002 and ADR 0003, docs re-filed into the brief's sections.

### Changed
- Apps renamed to `customer-mobile`, `shop-mobile`, `rider-mobile`, `admin-web`; `schemas` → `validation`,
  `utils` → `shared-utils`, `tokens` + `ui` → `design-system`; `supabase/` → `infrastructure/supabase`; API folders
  and module names per the brief.
- `ci.yml` checks only affected workspaces and no longer builds every app.

## 2026-12-07 — Architecture inspection and deployment proposal
- Gap analysis against the structure brief and the hosting proposal, for approval.

## 2026-12-01…06 — Slice A: identity and access
- Phone + SMS code sign-in for the three apps (Africa's Talking via Supabase Auth hook), profile and phone change.
- Staff sign-in with password + TOTP, invitations, authenticator set-up and reset (maker-checker), password reset,
  sessions, approvals inbox, audit log.
- Roles in access tokens; sign-up with consent records.

## 2026-12-01 — Phase 0 foundations
- Monorepo, design tokens verified against the designs, shared schemas and money/phone helpers.
- Database foundations: RLS everywhere, append-only hash-chained audit log, maker-checker in the database,
  versioned configuration, idempotency; payments locked to sandbox (D-17).
- API skeleton with authentication, RBAC, validation, rate limits, OpenAPI contract and typed client; worker with
  approval escalation; admin and mobile shells.
- Product spec, decision register, screen register and approved designs.
