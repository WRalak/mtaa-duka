# Mtaani

Neighbourhood shopping and delivery for Kenya. Monorepo for the customer app (**Mtaani**), shop app (**Mtaani Duka**),
rider app (**Mtaani Rider**), admin web (**Mtaani Ops**), the API and background workers.

- Product spec and decisions: [`docs/spec/`](docs/spec/README.md) — start with the decisions register.
- Designs (source of truth for appearance): [`design/`](design/README.md).
- Status: **Phase 0 (foundations)**. Payments run in **sandbox only** until the escrow/licensing review and Safaricom
  arrangements are signed off (D-17). No production Supabase project exists yet (D-13).

## Layout

| Path | What |
|---|---|
| `apps/customer`, `apps/shop`, `apps/rider` | Expo + React Native + Expo Router (`ke.mtaani.customer`, `ke.mtaani.duka`, `ke.mtaani.rider`) |
| `apps/admin` | Next.js App Router + Tailwind v4 (Mtaani Ops) |
| `apps/api` | Express 5 API — the only writer of business state |
| `apps/worker` | BullMQ workers (Phase 0: approval escalation only; no job ever moves money) |
| `packages/tokens` | Colours, type, spacing, radii, central font config (Satoshi; files awaited) |
| `packages/schemas` | Zod schemas shared by API and clients |
| `packages/domain` | Pure business rules: money/commission, order state machine, maker-checker, hold policy, float thresholds, payments flag |
| `packages/db` | Postgres access, repositories, test helpers |
| `packages/ui`, `packages/ui-web` | React Native and web components built from the tokens |
| `packages/api-client` | Typed client generated from `openapi/openapi.json` |
| `supabase/` | Migrations (Supabase CLI), config, test shim |

## Develop

```bash
pnpm install
pnpm db:test:start          # local Postgres 16 + Redis (prints TEST_DATABASE_URL / TEST_REDIS_URL)
export TEST_DATABASE_URL=postgres://postgres@localhost:54329/mtaani_test TEST_REDIS_URL=redis://localhost:63799
pnpm lint && pnpm typecheck && pnpm test
pnpm openapi                # regenerate the contract and typed client after API changes
```

With Docker available, `supabase start` + `supabase db reset` applies the same migrations to a full local Supabase stack.
