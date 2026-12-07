# Deployment guide

Mtaani is one repository with **five applications** (`customer/`, `shop/`, `rider/`, `admin/`, `backend/`) plus the
database (`supabase/`). Each is built, configured, versioned, released and rolled back on its own; a change to one
application never redeploys another. The backend is one build that runs as two Render services (API and worker),
always on the same release; layout in ADR 0004. Approved architecture:
[deployment proposal](../decisions/reviews/2026-12-07-deployment-architecture-proposal.md) (H-1…H-10), ADR 0003.

| Deployable | Where it runs | Workflow | Release tag | Production URL / channel |
|---|---|---|---|---|
| Backend — API | Render web service, backend image (`node dist/server.js`) | `deploy-backend.yml` | `backend@x.y.z` | `https://api.mtaani.co.ke` |
| Backend — worker | Render background worker, same image digest (`node dist/worker.js`) | `deploy-backend.yml` (same run) | `backend@x.y.z` | — |
| Admin (Mtaani Ops) | Render web service (container) | `deploy-admin.yml` | `admin@x.y.z` | `https://admin.mtaani.co.ke` |
| Customer app | EAS Build → Google Play (iOS later, H-9) | `deploy-customer.yml` | `customer@x.y.z` | EAS channel `production` |
| Shop app | EAS → Google Play | `deploy-shop.yml` | `shop@x.y.z` | EAS channel `production` |
| Rider app | EAS → Google Play | `deploy-rider.yml` | `rider@x.y.z` | EAS channel `production` |
| Database | Supabase (migrations, `send-sms` Edge Function, auth config) | `deploy-database.yml` | — (by dispatch) | Supabase project of the environment |

Staging mirrors production: `api.staging.mtaani.co.ke`, `admin.staging.mtaani.co.ke`, EAS channel `staging`
(Play internal testing track), a separate Supabase project with fake data only. Nothing is released to production
that has not run on staging.

## How a change flows

1. **Pull request.** `ci.yml` checks the repository rules and the affected workspaces. Each deploy workflow
   whose application (or a shared package it uses) changed runs its verify job: typecheck, tests, production build, client bundle scan.
2. **Merge to `main`.** Only the workflows whose paths changed run. Containers: build
   `ghcr.io/<owner>/mtaani-<app>:sha-<commit>` (`mtaani-backend`, `mtaani-admin`), deploy that digest to staging, wait
   until staging reports the commit (backend: then the same digest to the worker service), run admin smoke tests. Mobile: OTA update to `staging` if the native runtime (fingerprint) is unchanged, otherwise a
   new staging build submitted to Play internal testing. Database: migrations, function and auth config to staging.
3. **Release to production.** Bump the app's `package.json` version, merge, then push the tag (e.g. `backend@1.4.0`),
   or run the workflow manually with `environment=production`. The `production` GitHub Environment requires a reviewer
   who is not the person who started it (H-7). Containers: the exact image digest that ran on staging is deployed —
   nothing is rebuilt. Mobile: `mode=build` (store build, 5 % staged rollout) or `mode=update` (OTA, only if a
   production build with the same runtime exists).

## Versioning

- Each app has its own semantic version in its `package.json` and its own tag prefix.
- The running version is visible: `X-Mtaani-Version: <version>+<sha>` on API and admin responses, `version`/`sha` in
  `/health/*` and `/api/health`, `release` in Sentry events, `X-Client` from the apps.
- Mobile build numbers are incremented by EAS (`autoIncrement`, remote app version source).

## API and app compatibility

- `/v1` changes are additive only; CI blocks breaking changes against the last `backend@` release (oasdiff).
- Old app versions keep working. When an app version must stop working, set its minimum in admin → App versions
  (A28) for that app and platform; a second person approves it, and older builds then receive
  `426 UPGRADE_REQUIRED` and show the update screen (CP-17, SP-10, RP-12). Riders are blocked only after their
  current job. Make sure the new version is live in the store first. With no policy the gate is off. (The earlier
  `clients.min_supported` config key is no longer read.)
- Database changes follow expand → migrate → contract ([DATABASE_SCHEMA.md](../database/DATABASE_SCHEMA.md)), so
  the previous API version keeps working during and after a migration and can be rolled back to.

## Health checks

| Deployable | Check | Used by |
|---|---|---|
| API | `/health/live` (process), `/health/ready` (database, Redis, not draining) | Render health check, deploy wait, uptime monitor |
| Admin | `/api/health` (reports whether the API answers) | Render health check, deploy wait, uptime monitor, smoke tests |
| Worker | Redis heartbeat `mtaani:worker:heartbeat` (90 s expiry) | Alert ([monitoring](../../infrastructure/monitoring/README.md)) |

On shutdown the API stops reporting ready, finishes in-flight requests and exits within 25 seconds.

## Rollback

| Deployable | How | Time |
|---|---|---|
| Backend (API and worker together), admin | Actions → `deploy-backend` / `deploy-admin` → Run workflow → `environment=production`, `ref=<previous tag>` (redeploys that image digest). In an emergency, Render → service → Deploys → roll back | Minutes |
| Mobile, OTA update | `eas update:rollback` or republish the previous tag with `mode=update` | Minutes; devices pick it up on next launch |
| Mobile, store build | Halt the staged rollout in Play Console; fix forward with a new build | Hours |
| Database | Fix forward with a new migration. Data loss or corruption: point-in-time restore of the Supabase project, then redeploy the matching API version | Depends on restore |

## First-time set-up (per environment, staging first)

1. Domain and DNS for `mtaani.co.ke` (A-10).
2. Supabase project in the chosen region (D-13/D-20): set Auth hook secrets and `supabase secrets set` for
   `send-sms`; record the project ref as `SUPABASE_PROJECT_REF` on the GitHub Environment.
3. Render: registry credential `ghcr-mtaani`, then apply `infrastructure/deployment/render.yaml` with `ENV` replaced;
   fill the `sync: false` secrets; add custom domains; copy service ids into repository variables
   `RENDER_SERVICE_{API,WORKER,ADMIN}_{STAGING,PRODUCTION}`.
4. GitHub Environments `staging` and `production`: secrets `RENDER_API_KEY`, `SUPABASE_ACCESS_TOKEN`,
   `SUPABASE_DB_PASSWORD`, `EXPO_TOKEN`; variables `API_BASE_URL`, `ADMIN_BASE_URL`, `SUPABASE_PROJECT_REF`.
   Production: at least two required reviewers, prevent self-review, deployment tags `*@*` and branch `main` only.
5. Expo: one EAS project per app; repository variables `EXPO_OWNER`, `EAS_PROJECT_ID_{CUSTOMER,SHOP,RIDER}`;
   `EXPO_PUBLIC_*` values in EAS environments `preview` (staging) and `production`; Play service account for submit.
6. Sentry projects (EU) and DSNs; uptime monitors; alert routing ([monitoring](../../infrastructure/monitoring/README.md)).

Not yet verified against live services (no accounts exist yet): Render API response fields used by
`scripts/ci/src/render-deploy.mjs`, `eas build:list` filters, Supabase backups API. Check them on the first staging run.
