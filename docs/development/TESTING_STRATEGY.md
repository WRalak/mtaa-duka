# Testing strategy

Tests prove the rules that matter most: money is never wrong, nobody approves their own request, history cannot be
changed, and clients cannot reach what they shouldn't. Approved tools (Q-7): Vitest, Jest + React Native Testing
Library, Playwright, Maestro.

## Layers

| Layer | Tool | Where | What it covers |
|---|---|---|---|
| Unit | Vitest | `packages/*/test`, `apps/api/src/**/__tests__` | Money rounding, phone formats, version parsing, permissions, tokens vs `design/mtaani.css`, state machines, policies |
| API integration | Vitest + Supertest against real Postgres 16 and Redis | `apps/api/test` | Every endpoint: auth, roles, validation, idempotency replay/conflict, maker-checker, audit entries, rate limits, health, version gate |
| Database | Vitest against real Postgres (Supabase shim) | `packages/supabase/test`, `apps/api/test/database.test.ts` | RLS per role, append-only and tamper detection, config immutability, approval guards, drift between readable SQL and migrations |
| Worker | Vitest | `apps/worker/test` | Jobs, heartbeat; guard that no job touches holds, payouts, float or B2C |
| Mobile components | Jest (`jest-expo`) + React Native Testing Library | `apps/*-mobile/tests` | Screens with the API and auth mocked at the hook boundary: sign-in, wrong-code lock, resend timer, settings saves |
| Mobile flows | Maestro | `apps/*-mobile/tests/e2e` | Sign-in on a real build. Needs an emulator or device and a test OTP on local or staging Supabase; not run in CI containers |
| Admin end-to-end | Playwright | `apps/admin-web/e2e` | Health, CSP and hydration smoke tests against a running admin + API; runs after every staging and production deploy |
| Repository rules | Vitest + scripts | `scripts/ci` | Workflow trigger paths, migration rules, client bundle secret scan |
| Contract | OpenAPI + oasdiff | `ci.yml` | Generated contract and client in sync; no breaking `/v1` change |

Required suites as features arrive (Slices C–I): claim race, state machine transitions, double-entry balance,
idempotent callbacks, reconciliation, hold and release, settlement.

## Rules

- Tests use real Postgres and Redis, not mocks, for anything touching data rules.
- No test data is presented as production data; seed data is fake and development-only.
- A bug fix comes with a test that fails without it.
- Never skip or weaken a test to get a green build.

## Running

```bash
npm run db:up                                  # Docker; or npm run db:test:start on Linux without Docker
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
npm run test                                   # everything
npx turbo run test --filter=@mtaani/api    # one workspace
npm run test -w @mtaani/customer-mobile  # Jest for one app
npm run e2e -w @mtaani/admin-web         # Playwright (needs admin + API running; ADMIN_BASE_URL)
maestro test -e APP_ID=ke.mtaani.customer.staging -e TEST_PHONE=… -e TEST_CODE=… apps/customer-mobile/tests/e2e/sign-in.yaml
```

## In CI

`ci.yml` tests the workspaces affected by a pull request; each app's workflow tests that app and every package it
uses before building it. 212 tests at 2026-12-07.
