# infra

| Path | Purpose |
|---|---|
| `docker-compose.yml` | Postgres 16 + Redis 7 for local work and tests (`docker compose -f infra/docker-compose.yml up -d`) |
| `scripts/test-db.sh` | Same services without Docker (uses local Postgres 16 and Redis binaries) |
| `env/*.env.example` | Environment templates per app. Real values live in the host's secret manager, never in git |

CI is in `.github/workflows/`. EAS build and deployment configuration are added when the hosting decision (D-13) is made.
