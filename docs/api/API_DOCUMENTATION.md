# API documentation

The API (`backend`, `https://api.mtaani.co.ke`, staging `https://api.staging.mtaani.co.ke`) is the **only writer of
business state**. Mobile apps and the admin call it with the user's Supabase access token.

## The contract

- **Source:** Zod schemas in `shared/validation`, registered with `zod-to-openapi`.
- **Document:** `backend/openapi/openapi.json` (OpenAPI 3.1), checked in. Regenerate with `pnpm openapi`, which also
  regenerates the typed client `shared/api-client` (`openapi-fetch`). CI fails if either is out of date.
- **Browse:** Swagger UI at `/docs` and the raw document at `/openapi.json` in development and staging
  (`API_DOCS_ENABLED`, off by default in production).
- Endpoint requirements for later slices: [api-requirements.md](api-requirements.md); data per screen:
  [screen-endpoint-map.md](screen-endpoint-map.md).

## Conventions

| Topic | Rule |
|---|---|
| Versioning | Everything under `/v1`. Within `/v1` changes are **additive only** (new endpoints, new optional fields, new enum values clients tolerate). A breaking change needs `/v2` running alongside `/v1` until supported app versions stop using it. CI runs `oasdiff breaking` against the last `backend@` release |
| Auth | `Authorization: Bearer <Supabase access token>`. Staff routes (`/v1/admin/*`) also need an active staff record and an MFA (AAL2) session |
| Errors | `{ "error": { "code", "message", "requestId", "details?" } }`. Codes are listed in `shared/types` (`ERROR_CODES`); messages are safe to show |
| Request id | `X-Request-Id` accepted or generated, returned on every response and logged |
| Idempotency | `Idempotency-Key` required on decisions, money, claims and payouts. Same key + same body replays the stored response; same key + different body → 409 |
| Client version | Mobile apps send `X-Client: customer/1.2.0 (34) android`. Below the minimum set for that app and platform in `app_release_policies` (admin A28), requests get **426 `UPGRADE_REQUIRED`** with `details: {app, platform, minimum, storeUrl}` and the policy's message; the apps then show CP-17 / SP-10 / RP-12. `/v1/public/*` is never gated. No policy = gate off |
| Release | Every response carries `X-Mtaani-Version: <version>+<sha>` |
| Rate limits | 300/min per IP and 120/min per user on `/v1` (Redis-backed in production); 429 with `RATE_LIMITED` |
| Pagination | Lists take `?limit=&cursor=` and return `{ "items": [...], "nextCursor": "…" \| null }`. The cursor is opaque (keyset on `created_at, id`, newest first): pass it back unchanged; a tampered cursor is 400 `VALIDATION_FAILED`. Filters apply before the limit. Helper: `backend/src/common/utils/pagination.ts`. (The audit list still returns a numeric `nextCursor` until its own change.) |
| Outbound calls | Third-party calls go through `integrations/http`: timeouts, retries only when repeating is safe, circuit breaker; a provider that is down answers 503 `SERVICE_UNAVAILABLE` |
| Money | Integers in whole KSh. The API never trusts amounts, statuses, roles or payout details sent by a client |
| Time | ISO 8601 UTC on the wire; displayed in Africa/Nairobi |

## Endpoints (built)

| Method and path | Who | Purpose |
|---|---|---|
| `GET /health/live` | Host | Process is up (never touches dependencies) |
| `GET /health/ready` | Host, deploy checks | Database and Redis answer and the process is not draining; includes `version`, `sha`, `env` |
| `GET /v1/me` · `PATCH /v1/me` | Signed-in user | Profile and roles; update preferences (data saver, SMS updates, name, language) |
| `POST /v1/me/register` | Signed-in user | Create the profile, grant the app role, record Terms and Privacy consent |
| `POST /v1/me/consents` | Signed-in user | Record a consent |
| `POST /v1/me/phone-change/check` · `…/complete` | Signed-in user | Change phone number (C42–C43) |
| `GET /v1/staff/me/invitation` · `POST …/activate` | Invited staff | Accept an invitation after setting a password and authenticator |
| `GET /v1/staff/me/security` · `POST …/sessions/sign-out-others` · `DELETE …/sessions/:id` | Staff | Own sessions (A26) |
| `GET /v1/admin/approvals` · `GET …/:ref` · `POST …/:ref/approve` · `POST …/:ref/reject` | Checker roles | Maker-checker queue (A18) |
| `GET /v1/admin/staff` · `GET/POST …/invites` · `DELETE …/invites/:userId` · `POST …/:userId/mfa-reset` | `staff.manage` | Staff and invitations (A22, A25) |
| `GET /v1/admin/audit` | Staff (all entries: `audit.view_all`) | Audit log |
| `GET /v1/admin/payments/mode` | Staff | Sandbox / production state of payments (D-17) |
| `GET /v1/public/app-release?app&platform&version` | Anyone (no token) | Installed, minimum and latest version, `updateRequired`, `updateAvailable`, store link, message (H-8) |
| `GET /v1/public/legal/:id` (`terms`, `privacy`) | Anyone | Terms or Privacy Policy as Markdown with `status: draft` until counsel approves (B-18) |
| `GET /v1/coverage?lat&lng` · `PUT /v1/coverage/waitlist` | Customer | Is this point inside an active service area (C06); join or leave the waitlist |
| `GET /v1/me/deletion` · `POST /v1/me/deletion` · `DELETE /v1/me/deletion` | Signed-in user | Deletion status and what is kept; schedule (body `{app, confirm: "DELETE"}`, 30-day grace); cancel. Staff → 403 `STAFF_ACCOUNT` |
| `GET /v1/me/export?app=` | Signed-in user | Personal data as a JSON attachment; 10 privacy requests an hour |
| `GET /v1/admin/service-areas` · `GET …/:id` · `POST` · `PATCH …/:id` · `POST …/:id/activation-requests` · `POST …/:id/deactivate` | `service_areas.manage` | Areas (A27). Editing a live area or activating returns **202** with an approval ref; deactivation is immediate |
| `GET /v1/admin/app-releases` · `POST …/change-requests` | `app_releases.manage` | Version rules (A28); changes need approval |
| `GET /v1/admin/privacy-requests` | `privacy_requests.view` | Deletion and export requests with masked ids (A29) |

Webhooks (Daraja callbacks) and realtime channels arrive with Slices C–E; see [api-requirements.md](api-requirements.md).
