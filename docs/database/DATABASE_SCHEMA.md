# Database schema (as built)

Supabase Postgres 16, managed from `infrastructure/supabase` (`supabase … --workdir infrastructure`). This page lists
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
| `config_values` | Every pilot business value (commission, payment mode, float thresholds, approval due time, refund limit, client minimum versions) | `key`, `scope_type`/`scope_id`, `version`, `status` draft → pending_approval → published → superseded, `approval_id` | `approval_id` → `approval_requests` (by convention) | One published row per key and scope; published rows immutable (new version instead); not deletable once published |
| `approval_requests` | Maker-checker queue (D-6) for sensitive actions | `ref` (APR-…), `action`, `payload`, `reason`, `required_roles`, `requested_by`, `status`, `due_at`, `decided_by` | `requested_by`/`decided_by` → staff user ids | CHECK `decided_by <> requested_by`; decided requests frozen; content immutable; no deletes |
| `audit_log` | Every staff, system and user action that changes state, with before/after | `actor_*`, `action`, `action_group`, `account_*`, `transaction_*`, `before`, `after`, `approval_ref`, `request_id`, `prev_hash`, `hash` | References other rows by type + id (text), so entries outlive what they describe | **Append-only**, SHA-256 hash-chained (tamper detection), no truncate |
| `idempotency_keys` | Replays of money, claim and decision requests | (`user_id`, `route`, `key`), `request_hash`, stored response, `expires_at` (24 h) | — | Server only |

Enums: `app_role`, `staff_role` (super_admin, ops_manager, finance_manager, fraud_investigator, customer_support,
verification), `approval_status`, `approval_action` (refund.above_limit, hold.place, hold.release, hold.outcome,
payout_destination.verify, float.topup, case.decision, config.publish, ledger.adjustment, verification.reject,
staff.role_change, account.restrict, staff.mfa_reset), `actor_kind`.

## Functions

| Function | Used by | Purpose |
|---|---|---|
| `public.custom_access_token_hook(event)` | Supabase Auth | Adds `app_roles`, `staff_role` and `staff_status` claims to every access token |
| `public.escalate_overdue_approvals(now)` | Worker job `approval-escalation` | Marks pending approvals past `due_at` as escalated (Super admin decides) |
| `app.forbid_mutation`, `app.config_guard`, `app.approval_guard`, `app.audit_chain` | Triggers | The protections in the table above |

Readable copies of every function and policy are in `infrastructure/supabase/schema/`; drift tests fail if they differ
from the migrations.

## Migrations

| File | Content |
|---|---|
| `0001_core.sql` | Tables above, triggers, RLS |
| `0002_pilot_config.sql` | Pilot configuration values (labelled `pilot`, replaceable by approved versions) |
| `0003_approval_escalation.sql` | Escalation function |
| `0004_auth.sql` | Staff invitation columns, access-token hook, `staff.mfa_reset` action |

Rules (checked on every pull request by `scripts/ci/src/check-migrations.mjs`):

1. A released migration is never edited; fix forward with a new one.
2. Files are `NNNN_snake_case.sql`, continuing the sequence, each with a `down/` script for emergencies.
3. **Expand → migrate → contract.** Additive changes ship first and the API stays compatible with the old and the new
   schema. A destructive statement (`DROP`, rename, type change, `SET NOT NULL`, `TRUNCATE`) goes in a later
   migration marked `-- contract-step: <why it is safe now>`, after no deployed API or worker version uses it.
4. Production migrations run only by approved dispatch of `database-migrations.yml`, after confirming point-in-time
   recovery or a backup from the last 24 hours. Recovery is restore, not the down script.

## Seed data

`infrastructure/supabase/seed/` holds **development-only** fake data. It is never applied to staging or production,
and nothing in it is presented as real.
