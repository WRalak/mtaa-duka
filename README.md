# Mtaani

Neighbourhood shopping and delivery for Kenya. One repository, five independently deployed applications:

| Folder | App | Who | Ships to |
|---|---|---|---|
| [`customer/`](customer) | **Mtaani** (Expo React Native) | Customers | Google Play via EAS |
| [`shop/`](shop) | **Mtaani Duka** (Expo React Native) | Shops | Google Play via EAS |
| [`rider/`](rider) | **Mtaani Rider** (Expo React Native) | Riders | Google Play via EAS |
| [`admin/`](admin) | **Mtaani Ops** (Next.js) | Mtaani staff | `admin.mtaani.co.ke` |
| [`backend/`](backend) | API + background worker (Express, BullMQ) — owns business logic, permissions, orders, payments, fraud and finance | All apps | `api.mtaani.co.ke` (API) and a worker service, one image |

Supporting folders: [`supabase/`](supabase) (Postgres migrations, Auth, Edge Functions — one project per environment),
[`shared/`](shared) (types, validation, API client, auth, permissions, utils, constants, design system, config),
[`docs/`](docs/README.md), [`infrastructure/`](infrastructure/README.md) and [`scripts/`](scripts). Every app talks
to the backend API; none imports another app's code.

**Status (2026-12-07):** Phase 0 and Slice A (sign-in for every app, staff access with MFA, approvals, audit) are
built. The deployment pipeline is ready; staging and production are not created yet (A-10, A-11, D-13). Payments run
in **sandbox only** until the escrow/licensing review and Safaricom arrangements are signed off (D-17).

- Documentation index: [`docs/README.md`](docs/README.md) — start with the [decision register](docs/decisions/DECISION_REGISTER.md).
- Layout: [`docs/architecture/PROJECT_STRUCTURE.md`](docs/architecture/PROJECT_STRUCTURE.md).
- Designs (source of truth for appearance): [`docs/design/`](docs/design/README.md).

## Develop

You need **Node 22**, **pnpm 10** (`corepack enable`, or `npm install -g pnpm@10.28.0`), **Docker Desktop** and **VS Code**.

### In VS Code

1. Open the repository folder and accept **Install all** for the recommended extensions (`.vscode/extensions.json`).
2. In the terminal: `pnpm install`.
3. **Terminal → Run Task… → Mtaani: start everything.** This creates each app's local env file from its
   `.env.example` (never overwriting), starts Postgres and Redis in Docker, applies the migrations with fake
   development data, then starts the backend API, the backend worker and the admin, each in its own terminal.
4. Open:
   - API docs: <http://localhost:4000/docs> · API health: <http://localhost:4000/health/ready>
   - Admin: <http://localhost:3000>
5. Debug with **Run and Debug (F5)**: *Debug backend API*, *Debug backend worker*, *Debug admin (server)*, *Debug current Vitest file*
   or *Debug backend (API + worker) + admin*. Breakpoints work in the TypeScript source.
6. Tests: **Terminal → Run Task… → Mtaani: check** (lint, typecheck, all tests), or the Testing panel
   (Vitest, Jest for the mobile apps, Playwright for the admin).

Mobile apps: run the task *Mtaani: customer app (Expo)* (or shop / rider) and open it in an Android emulator, or in a
development build on a phone. On a phone, set `EXPO_PUBLIC_API_URL` in the app's `.env` to your computer's network
address (e.g. `http://192.168.1.20:4000`); `localhost` on the phone is the phone itself.

**Not yet available locally:** signing in. The Docker database has no Supabase Auth, so the admin login and the
apps' phone sign-in screens open but can't complete. Signing in locally needs the full Supabase stack
(`supabase start`) plus test phone numbers or Africa's Talking sandbox keys.

### From a terminal

```bash
pnpm install
pnpm setup:env              # each app's .env from its .env.example
pnpm db:up && pnpm db:reset # Postgres 16 + Redis in Docker; migrations + fake development data
pnpm dev:backend            # API: http://localhost:4000/docs
pnpm dev:worker             # backend worker (BullMQ)
pnpm dev:admin              # http://localhost:3000
pnpm dev:customer           # or dev:shop / dev:rider (Expo)
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
pnpm lint && pnpm typecheck && pnpm test
pnpm openapi                # regenerate the API contract and typed client after API changes
```

Variables: [`docs/development/ENVIRONMENT_VARIABLES.md`](docs/development/ENVIRONMENT_VARIABLES.md).

## Release

Every application is released on its own, staging first, production by tag (`backend@1.2.0`, `customer@1.2.0`, …) with a second
person's approval. See [`docs/operations/DEPLOYMENT_GUIDE.md`](docs/operations/DEPLOYMENT_GUIDE.md).
