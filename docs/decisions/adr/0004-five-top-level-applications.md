# ADR 0004 · Five top-level application folders

- **Status:** accepted 2026-12-07 (the owner approved the
  [restructure plan](../reviews/2026-12-07-five-app-restructure-plan.md) and its proposals). Supersedes the folder
  names of [ADR 0002](0002-structure-to-brief.md), the separate worker deployable of
  [ADR 0003](0003-independent-deployment.md) (Q-2, H-4) and npm workspaces (Q-9).
- **Context:** the owner wants to open the repository and immediately see the five applications — `customer`,
  `shop`, `rider`, `admin`, `backend` — as top-level folders, not inside `apps/`, each independently buildable,
  configurable, hosted and deployed, on pnpm workspaces and Turborepo. The backend owns business logic, permissions,
  order orchestration, payments, fraud and finance.
- **Decision:**
  - `apps/customer-mobile` → `customer/`, `apps/shop-mobile` → `shop/`, `apps/rider-mobile` → `rider/`,
    `apps/admin-web` → `admin/`, `apps/api` → `backend/`. Packages `@mtaani/customer`, `shop`, `rider`, `admin`,
    `backend`.
  - The worker becomes the backend's second entry point (`backend/src/worker.ts`, jobs in `backend/src/jobs`), not a
    sixth top-level folder. One package, one image; it runs as two Render services (API: `node dist/server.js`,
    worker: `node dist/worker.js`) deployed with the same digest by `deploy-backend.yml`, tag `backend@x.y.z`. The
    worker keeps its own smaller configuration (`src/config/worker-env.ts`, its own Render env group: no service-role
    key, no payment credentials), a lint rule keeps HTTP code out of `jobs/` and `worker.ts`, and the guard test that
    no job moves money stays.
  - `packages/*` → `shared/*`; `shared-utils` → `shared/utils` (`@mtaani/utils`); `supabase` package →
    `shared/supabase-client` (`@mtaani/supabase-client`), so it is not confused with the top-level `supabase/`.
  - `infrastructure/supabase` → `supabase/` (the CLI no longer needs `--workdir`); `design/` → `docs/design/`, whole.
  - pnpm 10 workspaces (`pnpm-workspace.yaml`, `node-linker=hoisted` for Metro) and Turborepo; internal dependencies
    are `workspace:*`. Images install pnpm, `turbo prune`, then a frozen install.
  - Workflows: `deploy-customer.yml`, `deploy-shop.yml`, `deploy-rider.yml`, `deploy-admin.yml`,
    `deploy-backend.yml`, `deploy-database.yml`, plus `ci.yml`. The trigger-path check reads the five application
    folders and `shared/*`, and requires `pnpm-lock.yaml`.
  - Lint: an application never imports another application (relative `../shop/…` or `@mtaani/backend`).
- **Unchanged:** every rule of ADR 0003 except the worker being its own build — staging before production, promotion
  by image digest, second-person approval, per-application configuration, no secrets in clients.
- **Consequences:** reviews and ADRs 0001–0003 describe paths as of their date. Nothing was deployed yet, so the
  Render services and env groups are created with the new names (`mtaani-backend-api-<env>`,
  `mtaani-backend-worker-<env>`); repository variables `RENDER_SERVICE_{API,WORKER,ADMIN}_{STAGING,PRODUCTION}` keep
  their names. Current layout: [PROJECT_STRUCTURE.md](../../architecture/PROJECT_STRUCTURE.md).
