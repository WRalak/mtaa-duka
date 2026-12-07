# Runbook · Supabase region benchmark (Frankfurt vs Singapore)

Approved 2026-12-01 (decision D-20). Purpose: measure performance from Kenya to choose a region. This does **not**
decide legal compliance; that comes from the data-protection review (`docs/security/hosting-data-protection.md`).

## Rules
- Two **temporary, non-production** projects only. **Fake data only** — the seed creates synthetic rows and one synthetic
  user (`bench-…@example.test`) that the tool deletes again.
- Never connect either project to production credentials, real SMS, Daraja, FCM or any Mtaani production service.
- Run both regions from the **same Kenyan network and device**, back to back, at the same times of day.
- Delete both projects afterwards and record the deletion.

## Why it can't run from the engineering container
The cloud container has no Supabase account access and is not on a Kenyan network, so results from it would say nothing
about Kenyan users. Someone in Kenya runs the steps below (about 1 hour including setup).

## Steps
1. **Create the projects** (Supabase dashboard → New project, same plan for both):
   `mtaani-bench-fra` in *Central EU (Frankfurt)* and `mtaani-bench-sin` in *Southeast Asia (Singapore)*.
   Use a throwaway database password. Do not add team members beyond the person running the test.
2. **Seed** each project: SQL editor → paste `tools/region-benchmark/seed.sql` → Run.
3. **Collect keys** from Project Settings → API (URL, `anon`, `service_role`) and Database → connection string
   (Transaction pooler). Keep them in a local shell only; they are deleted with the project.
4. **Install** (laptop on the Kenyan network): `npm install`, then `cd tools/region-benchmark`.
5. **Run**, for each network you care about (at least Safaricom 4G; ideally also Airtel 4G and a fixed line), at a quiet
   time and again at peak (5–8 pm EAT):
   ```bash
   npm run bench --label frankfurt --network "Safaricom 4G, Nairobi, peak" --url https://<fra-ref>.supabase.co --anon-key <anon> --service-key <service_role> --db-url "<pooler url>" --n 100
   ```
   ```bash
   npm run bench --label singapore --network "Safaricom 4G, Nairobi, peak" --url https://<sin-ref>.supabase.co --anon-key <anon> --service-key <service_role> --db-url "<pooler url>" --n 100
   ```
   Optional: deploy the API's `/health/ready` to a test host in each region and add `--api-url`.
6. **Compare**: `npm run compare results/frankfurt-….json results/singapore-….json` and paste the table into
   `docs/security/hosting-data-protection.md` §9.7 with the date, network and device.
7. **Delete both projects** (Project Settings → General → Delete project). Record in §9.7: project refs, deletion time,
   who deleted, and confirm both no longer appear in the organisation's project list.

## What is measured
| Test | Represents |
|---|---|
| `https_health` | Network round trip to the region (TLS reused) |
| `db_read_20_rows` | A client read through the Data API (RLS on) |
| `db_insert` | A signed-in write |
| `auth_sign_in` | Auth service response (rate-limited, 20 samples) |
| `realtime_broadcast_rtt` | Order-status updates over Supabase Realtime |
| `postgres_select_1` (optional) | Direct database round trip |
| `api_health_ready` (optional) | Mtaani API hosted in the same region |

Report p50 / p95 / p99 in milliseconds. Decide on **p95 under peak on Safaricom 4G** first, then failures, then the
data-protection review.
