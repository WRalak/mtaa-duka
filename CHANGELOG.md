# Changelog

Repository-level history. Each deployable also has its own version (`apps/*/package.json`) and release tags
(`api@x.y.z`, `admin@x.y.z`, `worker@x.y.z`, `customer@x.y.z`, `shop@x.y.z`, `rider@x.y.z`); nothing has been
released to production yet (D-13, D-17). Format: newest first; dates are when work landed on the development branch.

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
