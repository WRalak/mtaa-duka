# Database schema (as built)

Supabase Postgres 16, managed from `supabase` (`supabase …`). This page lists
what **exists**; the full target design (orders, quotes, ledger, holds, float, cases…) is in
[database-requirements.md](database-requirements.md) and each table is added with its slice, documented here first.

## Rules every table follows

- **RLS on, deny by default.** Clients get narrow read policies on their own rows only. Every business write goes
  through the API, which connects as a server role; mobile and browser clients never write business or financial state.
- **History is immutable.** Append-only tables are protected by triggers that reject `UPDATE`, `DELETE` and
  `TRUNCATE` for every role, the service role included.
- **Business values are configuration**, versioned in `config_values` and published through maker-checker, never
  hard-coded.
- **Money** is whole Kenyan shillings in `bigint` columns (from Slice D); never floating point.

## Tables

| Table | Purpose | Key columns | Relationships | Protection |
|---|---|---|---|---|
| `profiles` | One row per person using any app: name, phone, language, data-saver and SMS preferences, account status | `id` (= auth user), `phone_e164` (Kenyan format, unique while not deleted), `status` active/restricted/deleted | `id` → `auth.users` (cascade) | Own row readable; only harmless preferences updatable by the user |
| `user_roles` | Which apps a person uses (`customer`, `shop_member`, `rider`, `staff`) | (`user_id`, `role`) | `user_id` → `auth.users` | Own rows readable; read by the access-token hook to put roles in the JWT |
| `staff_members` | Mtaani Ops staff: role, region scope, invitation and activation | `user_id`, `staff_role`, `status` invited/active/suspended/deactivated, `email`, `invited_by`, `mfa_enrolled_at` | `user_id` → `auth.users` (restrict: staff are never deleted) | No client access; read by the access-token hook |
| `consents` | Terms, privacy, location, document and device-signal consents with the version agreed | `user_id`, `kind`, `version`, `granted`, `at` | `user_id` → `auth.users` | **Append-only**; own rows readable |
| `config_values` | Every pilot business value (commission, payment mode, float thresholds, approval due time, refund limit; app minimum versions moved to `app_release_policies` in P1) | `key`, `scope_type`/`scope_id`, `version`, `status` draft → pending_approval → published → superseded, `approval_id` | `approval_id` → `approval_requests` (by convention) | One published row per key and scope; published rows immutable (new version instead); not deletable once published |
| `approval_requests` | Maker-checker queue (D-6) for sensitive actions | `ref` (APR-…), `action`, `payload`, `reason`, `required_roles`, `requested_by`, `status`, `due_at`, `decided_by` | `requested_by`/`decided_by` → staff user ids | CHECK `decided_by <> requested_by`; decided requests frozen; content immutable; no deletes |
| `audit_log` | Every staff, system and user action that changes state, with before/after | `actor_*`, `action`, `action_group`, `account_*`, `transaction_*`, `before`, `after`, `approval_ref`, `request_id`, `prev_hash`, `hash` | References other rows by type + id (text), so entries outlive what they describe | **Append-only**, SHA-256 hash-chained (tamper detection), no truncate |
| `idempotency_keys` | Replays of money, claim and decision requests | (`user_id`, `route`, `key`), `request_hash`, stored response, `expires_at` (24 h) | — | Server only |
| `cities` | Cities Mtaani works in. Seeded with **Nairobi** (`pilot`, `Africa/Nairobi`) — P-1 | `id`, `name`, `country_code`, `status` planned/pilot/live/paused, `timezone` | — | No client access |
| `service_areas` | One row per **neighbourhood** delivery area (B-1, A-8). **None seeded**: boundaries are added in admin once approved | `city_id`, `name`, `status` draft/active/inactive, `boundary` (GeoJSON Polygon/MultiPolygon, jsonb) with `bbox_*` and `area_km2`, `boundary_note`, `delivery_fee_ksh`, `extra_shop_fee_ksh`, `distance_charge_*`, `max_shops_per_order`, `shop_request_radius_m`, `ordering_opens/closes`, `accepting_orders`, `version`, `activation_approval_ref` | `city_id` → `cities` | No client access; an active area must have boundary, delivery fee and hours (CHECK); activation and live changes via maker-checker |
| `service_area_waitlist` | Customers outside every active area who asked to be told when Mtaani opens (C06) | `user_id`, `lat`/`lng` **rounded to 3 decimals (~100 m)**, `notified_at`, `notified_area_id` | `user_id` → `auth.users` (cascade) | No client access |
| `account_deletion_requests` | Account deletions (B-14) with the 30-day grace period | `user_id`, `app`, `status` scheduled/cancelled/processing/completed/failed, `requested_at`, `scheduled_for` (CHECK ≥ requested + 30 days), `attempts`, `retained` | `user_id` → `auth.users` | One open request per user; **no deletes**; completed and cancelled rows immutable (`app.deletion_request_guard`) |
| `data_export_requests` | Record of each personal-data export | `user_id`, `app`, `format`, `bytes`, `created_at` | `user_id` → `auth.users` | No client access |
| `app_release_policies` | Minimum supported and latest version per app and platform (H-8) | (`app`, `platform`), `min_supported_version`, `latest_version`, `store_url` (https), `message` (≤ 300), `approval_ref` | — | No client access; changed only through `app_release.change` approval |

Enums: `app_role`, `staff_role` (super_admin, ops_manager, finance_manager, fraud_investigator, customer_support,
verification), `approval_status`, `approval_action` (refund.above_limit, hold.place, hold.release, hold.outcome,
payout_destination.verify, float.topup, case.decision, config.publish, ledger.adjustment, verification.reject,
staff.role_change, account.restrict, staff.mfa_reset, service_area.activate, service_area.change, app_release.change), `actor_kind`.

**Geometry without PostGIS.** Boundaries are GeoJSON in `jsonb` with a bounding box in columns; the API narrows by
bounding box in SQL and runs the exact point-in-polygon test in TypeScript (`@mtaani/utils` `geo.ts`, property-tested).
This keeps the stock Postgres images used in CI and Supabase compatible. If areas grow to thousands or polygons to
very many points, enable the PostGIS extension and add a `geography` column in an expand migration.

## Functions

| Function | Used by | Purpose |
|---|---|---|
| `public.custom_access_token_hook(event)` | Supabase Auth | Adds `app_roles`, `staff_role` and `staff_status` claims to every access token |
| `public.escalate_overdue_approvals(now)` | Worker job `approval-escalation` | Marks pending approvals past `due_at` as escalated (Super admin decides) |
| `app.forbid_mutation`, `app.config_guard`, `app.approval_guard`, `app.audit_chain`, `app.deletion_request_guard` | Triggers | The protections in the table above |

Readable copies of every function and policy are in `supabase/schema/`; drift tests fail if they differ
from the migrations.

## Migrations

| File | Content |
|---|---|
| `0001_core.sql` | Tables above, triggers, RLS |
| `0002_pilot_config.sql` | Pilot configuration values (labelled `pilot`, replaceable by approved versions) |
| `0003_approval_escalation.sql` | Escalation function |
| `0004_auth.sql` | Staff invitation columns, access-token hook, `staff.mfa_reset` action |
| `0005_p1_accounts_areas_releases.sql` | P1: cities (Nairobi), service areas, waitlist, account deletion and export requests, app release policies, three approval actions |

Rules (checked on every pull request by `scripts/ci/src/check-migrations.mjs`):

1. A released migration is never edited; fix forward with a new one.
2. Files are `NNNN_snake_case.sql`, continuing the sequence, each with a `down/` script for emergencies.
3. **Expand → migrate → contract.** Additive changes ship first and the API stays compatible with the old and the new
   schema. A destructive statement (`DROP`, rename, type change, `SET NOT NULL`, `TRUNCATE`) goes in a later
   migration marked `-- contract-step: <why it is safe now>`, after no deployed API or worker version uses it.
4. Production migrations run only by approved dispatch of `deploy-database.yml`, after confirming point-in-time
   recovery or a backup from the last 24 hours. Recovery is restore, not the down script.

## Seed data

`supabase/seed/` holds **development-only** fake data. It is never applied to staging or production,
and nothing in it is presented as real.
