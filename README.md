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

Node 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm db:test:start          # local Postgres 16 + Redis (or: docker compose -f infrastructure/docker/docker-compose.yml up -d)
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
pnpm lint && pnpm typecheck && pnpm test
pnpm openapi                # regenerate the API contract and typed client after API changes
```

Each app has its own `.env.example`; copy it next to the app (there is no root `.env`). Variables:
[`docs/development/ENVIRONMENT_VARIABLES.md`](docs/development/ENVIRONMENT_VARIABLES.md).

| Run | Command |
|---|---|
| API | `pnpm --filter @mtaani/api dev` (Swagger UI at `http://localhost:4000/docs`) |
| Worker | `pnpm --filter @mtaani/worker dev` |
| Admin | `pnpm --filter @mtaani/admin-web dev` |
| A mobile app | `pnpm --filter @mtaani/customer-mobile start` (or `shop-mobile`, `rider-mobile`) |
| Full local Supabase | `supabase start --workdir infrastructure` then `supabase db reset --workdir infrastructure` (needs Docker) |

## Release

Every app is released on its own, staging first, production by tag (`api@1.2.0`, `customer@1.2.0`, …) with a second
person's approval. See [`docs/operations/DEPLOYMENT_GUIDE.md`](docs/operations/DEPLOYMENT_GUIDE.md).
