# Authentication and permissions

## Who signs in, and how

| People | App | Method | Session |
|---|---|---|---|
| Customers, shop owners and staff, riders | Mtaani, Mtaani Duka, Mtaani Rider | Phone number + 6-digit SMS code (Supabase Auth; SMS sent by Africa's Talking through the `send-sms` Edge Function, D-9). Terms and Privacy accepted before the code is sent | Supabase session stored in the device keystore (`expo-secure-store`), refreshed automatically |
| Mtaani staff | Mtaani Ops (admin) | Work email + password + authenticator code (TOTP) **on every sign-in** (D-14). Invitation only; no self sign-up | Supabase session cookie, MFA level AAL2 required on every staff route; ends after 30 minutes idle |

Sign-in protections: 60-second resend timer; 3 wrong codes lock code entry for 10 minutes on the device, and Supabase
rate-limits code sends and checks on the server. Staff password rules and lockout are enforced by Supabase Auth
(`infrastructure/supabase/config.toml`). A lost authenticator is reset by a Super admin and approved by a second
Super admin (`staff.mfa_reset`).

## Tokens and roles

The access token is a Supabase JWT. The `custom_access_token_hook` database function adds:

- `app_roles`: which apps the person uses (`customer`, `shop_member`, `rider`, `staff`), from `user_roles`;
- `staff_role` and `staff_status`: for staff, from `staff_members`.

The API verifies every token (HS256 secret or the project's JWKS) and **never trusts a role, amount, status or payout
detail sent by a client**. Registering in an app (`POST /v1/me/register`) grants only that app's role; shop
membership and rider approval are granted by verified processes (Slice B), never by the client.

## Staff roles and permissions

Roles: Super admin, Operations manager, Finance manager, Fraud investigator, Customer support, Verification.

Enforced permissions live in one package, `@mtaani/permissions`, used by both the API (`requirePermission`) and the
admin dashboard (navigation and page guards), so they cannot disagree:

| Permission | Roles | Enforced at |
|---|---|---|
| `staff.manage` (invite, change roles, request authenticator resets) | Super admin | `/v1/admin/staff`, admin `/staff`, `/roles` |
| `audit.view_all` (every audit entry; others see only their own) | Super admin, Fraud investigator | `/v1/admin/audit`, admin `/audit` |
| `approvals.decide_escalated` | Super admin | `/v1/admin/approvals` |

The wider page-visibility policy is open decision N-20; the A15 role matrix (`packages/permissions/src/matrix.ts`) is
the working policy until B-11 is confirmed. Pages not listed above are visible to all active staff.

## Maker-checker (D-6)

Sensitive actions are **requested** by one person and **decided** by another, with a written reason:

| Action | Checker roles (working policy, B-11/N-2) |
|---|---|
| Refund above the single-approver limit | Finance manager |
| Place / release / decide a hold | Finance manager, Super admin |
| Verify a payout destination; float top-up | Finance manager |
| Fraud case decision; staff role change; authenticator reset | Super admin |
| Publish configuration; ledger adjustment | Finance manager, Super admin |
| Reject a verification | Verification, Super admin |
| Restrict an account | Super admin, Fraud investigator |

Enforced three times: the domain rule, the API (`SELF_APPROVAL_FORBIDDEN`) and the database
(`CHECK decided_by <> requested_by`; decided requests frozen by trigger). Requests not decided by their due time are
escalated to Super admins by the worker. Every request and decision is in the audit log.

## Database access (RLS)

Row level security is on for every table and denies by default. Signed-in clients can read their own profile, roles
and consents and change only harmless preferences. Everything else is read and written by the API. The Supabase
service-role key exists only in the API's server environment — never in a mobile app, the admin's browser code, the
worker or this repository (checked by the client bundle scan and lint rules).
