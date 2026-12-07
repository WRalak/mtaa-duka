# infrastructure

| Path | Purpose |
|---|---|
| `supabase/` | Supabase project: `config.toml`, `migrations/` (+ `down/`), `seed/`, `functions/send-sms`, `config/templates`, readable `schema/` copies and DB tests. CLI: `supabase … --workdir infrastructure` |
| `docker/` | `api`, `worker` and `admin-web` Dockerfiles (non-root, health-checked, built from `turbo prune`) and `docker-compose.yml` (Postgres 16 + Redis 7 for local work) |
| `deployment/render.yaml` | Render Blueprint for one environment's services, env groups and Redis (apply once per environment) |
| `monitoring/` | What reports where, and the alert list |

Workflows are in `.github/workflows/` (one per deployable, plus `ci.yml`). Environment templates are per app:
`apps/*/.env.example`. How to release and roll back: `docs/operations/DEPLOYMENT_GUIDE.md`.
