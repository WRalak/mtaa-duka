# Mtaani

Neighbourhood shopping and delivery for Kenya. One repository, independently deployed apps:

| App | Who | Path | Ships to |
|---|---|---|---|
| **Mtaani** | Customers | `apps/customer-mobile` (Expo) | Google Play via EAS |
| **Mtaani Duka** | Shops | `apps/shop-mobile` (Expo) | Google Play via EAS |
| **Mtaani Rider** | Riders | `apps/rider-mobile` (Expo) | Google Play via EAS |
| **Mtaani Ops** | Mtaani staff | `apps/admin-web` (Next.js) | `admin.mtaani.co.ke` |
| API | All apps | `apps/api` (Express) — the only writer of business state | `api.mtaani.co.ke` |
| Worker | — | `apps/worker` (BullMQ) | Background service |
| Database | — | `infrastructure/supabase` (Supabase Postgres, Auth, Storage, Realtime) | Supabase project per environment |

**Status (2026-12-07):** Phase 0 and Slice A (sign-in for every app, staff access with MFA, approvals, audit) are
built. The deployment pipeline is ready; staging and production are not created yet (A-10, A-11, D-13). Payments run
in **sandbox only** until the escrow/licensing review and Safaricom arrangements are signed off (D-17).

- Documentation index: [`docs/README.md`](docs/README.md) — start with the [decision register](docs/decisions/DECISION_REGISTER.md).
- Layout: [`docs/architecture/PROJECT_STRUCTURE.md`](docs/architecture/PROJECT_STRUCTURE.md).
- Designs (source of truth for appearance): [`design/`](design/README.md).

## Develop

You need **Node 22**, **npm 10** (comes with Node 22), **Docker Desktop** and **VS Code**.

### In VS Code

1. Open the repository folder and accept **Install all** for the recommended extensions (`.vscode/extensions.json`).
2. In the terminal: `npm install`.
3. **Terminal → Run Task… → Mtaani: start everything.** This creates each app's local env file from its
   `.env.example` (never overwriting), starts Postgres and Redis in Docker, applies the migrations with fake
   development data, then starts the API, worker and admin, each in its own terminal.
4. Open:
   - API docs: <http://localhost:4000/docs> · API health: <http://localhost:4000/health/ready>
   - Admin: <http://localhost:3000>
5. Debug with **Run and Debug (F5)**: *Debug API*, *Debug worker*, *Debug admin (server)*, *Debug current Vitest file*
   or *Debug API + worker + admin*. Breakpoints work in the TypeScript source.
6. Tests: **Terminal → Run Task… → Mtaani: check** (lint, typecheck, all tests), or the Testing panel
   (Vitest, Jest for the mobile apps, Playwright for the admin).

Mobile apps: run the task *Mtaani: customer app (Expo)* (or shop / rider) and open it in an Android emulator, or in a
development build on a phone. On a phone, set `EXPO_PUBLIC_API_URL` in the app's `.env` to your computer's network
address (e.g. `http://192.168.1.20:4000`); `localhost` on the phone is the phone itself.

**Not yet available locally:** signing in. The Docker database has no Supabase Auth, so the admin login and the
apps' phone sign-in screens open but can't complete. Signing in locally needs the full Supabase stack
(`supabase start --workdir infrastructure`) plus test phone numbers or Africa's Talking sandbox keys.

### From a terminal

```bash
npm install
npm run setup:env              # each app's .env from its .env.example
npm run db:up && npm run db:reset # Postgres 16 + Redis in Docker; migrations + fake development data
npm run dev -w @mtaani/api        # http://localhost:4000/docs
npm run dev -w @mtaani/worker
npm run dev -w @mtaani/admin-web  # http://localhost:3000
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
npm run lint && npm run typecheck && npm run test
npm run openapi                # regenerate the API contract and typed client after API changes
```

Variables: [`docs/development/ENVIRONMENT_VARIABLES.md`](docs/development/ENVIRONMENT_VARIABLES.md).

## Release

Every app is released on its own, staging first, production by tag (`api@1.2.0`, `customer@1.2.0`, …) with a second
person's approval. See [`docs/operations/DEPLOYMENT_GUIDE.md`](docs/operations/DEPLOYMENT_GUIDE.md).
