# ADR 0001 · Repository structure

- **Status:** accepted (owner-supplied layout, 2026-12-01); layout superseded by [ADR 0002](0002-structure-to-brief.md) on 2026-12-07. Paths below are as of 2026-12-01.
- **Context:** Phase 0 was first built with `packages/domain`, `packages/db` and `packages/ui-web`. The owner then supplied the target tree (apps with route groups, API `modules/<domain>/` with routes · controller · service · repository · schemas · events, `packages/types`, `utils`, `supabase`, `infra/`).
- **Decision:** adopt the owner's tree. Business rules live in their API module (`apps/api/src/modules/<domain>/`); pure helpers shared by apps live in `packages/utils`; enums in `packages/types`; Zod in `packages/schemas`. Logic the worker shares with the API is a SQL function in `supabase/` (e.g. `escalate_overdue_approvals`), so the worker never imports API code.

## Where the repository differs from the tree, and why

| Tree says | Repository has | Reason |
|---|---|---|
| `supabase/functions/` = SQL functions | Readable copies of SQL functions; the **source of truth is `supabase/migrations/`**, and a test fails if a copy differs | The Supabase CLI applies only `migrations/`. `supabase/functions/` is also where Supabase expects Edge Functions; the Slice A send-SMS auth hook will be a sub-folder there |
| `supabase/policies/` | Readable per-table copies of the RLS statements, drift-tested against the migrations | Same reason |
| `packages/supabase` with generated types | Hand-maintained types for the client-readable tables, checked column-by-column against the migrated database by a test | `supabase gen types` needs Docker or a Supabase project, neither available yet (D-13). Switch to generated types when Supabase local runs |
| Fonts in each app's `assets/` | Satoshi lives once in `packages/tokens/fonts/` | D-21: one central font configuration; adding the files changes no screen |
| Admin routes listed | Also `approvals/` (A16), `float/` (A20), `holds/` (A21), `payments/mpesa/`, `verification/riders/` (A19), `staff/invite/` (A22), `account/security/` (A26), `(auth)/invite/[token]` (A23–A24), `(auth)/reset-password` (A25) | Screens added by decisions D-7, D-16, D-18 and the Slice A designs. "Neighbourhoods" uses the tree's `coverage/` route |
| Worker jobs listed | Adds `approval-escalation.ts` | Needed for maker-checker escalation (D-5, D-6); the listed jobs arrive with their slices |
| `utils` money "integer cents" | Business values are whole KSh integers; the database stores cents with a whole-shilling CHECK; `kshToCents` / `centsToKsh` convert at the boundary | D-3 rounds to whole shillings; M-Pesa moves whole shillings |
| API `integrations/` (daraja, fcm, sms), `realtime/` namespaces, other modules | Created with their slices; `realtime/` has the authenticated Socket.IO bootstrap now | No empty placeholder modules |
| — | `apps/api/src/modules/health/` | Liveness/readiness endpoints |

## Consequences
- Each module owns its routes, controller, service, repository and tests; `apps/api/src/routes.ts` mounts them.
- NativeWind is adopted (closes N-13). Mobile and admin share one Tailwind 3 preset from `packages/tokens`.
- `pnpm openapi` writes `apps/api/openapi/openapi.json` and regenerates `packages/api-client`; CI fails on drift.
