# infrastructure

| Path | Purpose |
|---|---|
| `docker/` | `backend.Dockerfile` (one image: API by default, worker with `node dist/worker.js`) and `admin.Dockerfile` (non-root, health-checked, built from `turbo prune`), and `docker-compose.yml` (Postgres 16 + Redis 7 for local work) |
| `deployment/render.yaml` | Render Blueprint for one environment's services (backend API, backend worker, admin), env groups and Redis (apply once per environment) |
| `monitoring/` | What reports where, and the alert list |

The Supabase project (migrations, Edge Functions, auth config) is the top-level `supabase/` folder. Workflows are in
`.github/workflows/` (`deploy-{customer,shop,rider,admin,backend,database}.yml`, plus `ci.yml`). Environment
templates are per application: `{customer,shop,rider,admin,backend}/.env.example`. How to release and roll back:
`docs/operations/DEPLOYMENT_GUIDE.md`.
