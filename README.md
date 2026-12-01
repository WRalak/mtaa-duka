# Mtaani

Neighbourhood shopping and delivery for Kenya. Monorepo for the customer app (**Mtaani**), shop app (**Mtaani Duka**),
rider app (**Mtaani Rider**), admin web (**Mtaani Ops**), the API and background workers.

- Product spec and decisions: [`docs/spec/`](docs/spec/README.md) — start with the decisions register.
- Designs (source of truth for appearance): [`design/`](design/README.md).
- Status: **Phase 0 (foundations)**. Payments run in **sandbox only** until the escrow/licensing review and Safaricom
  arrangements are signed off (D-17). No production Supabase project exists yet (D-13).

## Layout

Owner-supplied structure; deviations and reasons in [`docs/adr/0001-repository-structure.md`](docs/adr/0001-repository-structure.md).

| Path | What |
|---|---|
| `apps/customer`, `apps/shop`, `apps/rider` | Expo + Expo Router + NativeWind (`ke.mtaani.customer`, `ke.mtaani.duka`, `ke.mtaani.rider`) |
| `apps/admin` | Next.js App Router + Tailwind (Mtaani Ops) |
| `apps/api` | Express — the only writer of business state; `modules/<domain>/` = routes · controller · service · repository |
| `apps/worker` | BullMQ jobs (Phase 0: approval escalation only; no job ever moves money) |
| `packages/tokens` · `ui` · `types` · `schemas` · `utils` · `supabase` · `api-client` · `config` | Design tokens + presets · RN components · enums · Zod · money/phone/dates · typed DB client · generated API client · lint/tsconfig/prettier |
| `supabase/` | Migrations, readable policies/functions, dev seed |
| `infra/` | docker-compose, env templates, scripts |
| `design/`, `docs/` | Designs (source of truth for appearance); PRD, spec, ADRs, runbooks |

## Develop

```bash
pnpm install
pnpm db:test:start          # local Postgres 16 + Redis (or: docker compose -f infra/docker-compose.yml up -d)
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
pnpm lint && pnpm typecheck && pnpm test
pnpm openapi                # regenerate the contract and typed client after API changes
```

With Docker available, `supabase start` + `supabase db reset` applies the same migrations to a full local Supabase stack.
