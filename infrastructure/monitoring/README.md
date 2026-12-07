# Monitoring and alerts

Approved in H-6: **Sentry (EU region)** for errors, performance and uptime, plus the host's own metrics (Render).
Nothing here holds a secret: DSNs are set per service and environment in the host's secret store.

## What reports where

| Deployable | Errors / traces | Liveness | Release marker |
|---|---|---|---|
| Backend API | Sentry project `mtaani-api` (`SENTRY_DSN`), phones masked and query strings stripped before sending | Render health check `/health/ready`; Sentry uptime monitor on `https://api.mtaani.co.ke/health/ready` | `x-mtaani-version` header and `version`/`sha` in health responses |
| Backend worker (worker service, backend image) | Sentry project `mtaani-worker` | Redis key `mtaani:worker:heartbeat` (written every 30 s, expires after 90 s); the API's `/health/ready` reports it once the worker runs jobs that users wait on | `release` field of the heartbeat |
| Admin | Sentry project `mtaani-admin` (server errors via `instrumentation.ts`) | Render health check and uptime monitor on `/api/health` | `x-mtaani-version` header |
| Mobile apps | Deferred: `@sentry/react-native` needs a DSN and a native build to verify; added before the first store release (decision register) | — | `X-Client` header in API logs |
| Database | Supabase dashboard: CPU, connections, slow queries; daily backups / PITR | Supabase status | migration history |

Every event carries `environment` (staging / production) and `release` (`<version>+<sha>`), so a regression points
at one deploy of one app. Sentry is configured with `dataCollection` off for user data; no request bodies, cookies or
headers are sent.

## Alerts (production; staging alerts go to the dev channel only)

| Alert | Condition | Who | First action |
|---|---|---|---|
| API down | Uptime monitor fails 2 checks in a row (1-minute interval) | On-call engineer (SMS + email) | Check Render events; roll back the last API deploy (DEPLOYMENT_GUIDE, Rollback) |
| Admin down | Same, on the admin health check | On-call engineer | As above, admin service |
| Error spike | New issue, or > 20 events in 5 minutes in any project | On-call engineer | Read the issue; if it started with a release, roll back |
| Readiness failing | Render reports unhealthy instances for > 3 minutes | On-call engineer | Check `checks` in `/health/ready` (database / redis) |
| Worker silent | Heartbeat key missing for > 2 minutes | On-call engineer | Restart the worker; check Redis |
| Slow API | p95 latency > 1.5 s for 10 minutes (Sentry performance) | Engineering lead | Look at slow transactions and the database |
| Upgrade gate | Spike in `UPGRADE_REQUIRED` (426) responses after a `clients.min_supported` change | Product + engineering | Confirm the store build is live; lower the minimum if not |
| Payments (from Slice D) | Callback failures, reconciliation mismatches (docs/payments) | Finance ops + engineering | Payment runbook |

On-call rotation and the alert channel (SMS / email / chat) are an operations decision still to be recorded.
