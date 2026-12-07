# API documentation

The API (`apps/api`, `https://api.mtaani.co.ke`, staging `https://api.staging.mtaani.co.ke`) is the **only writer of
business state**. Mobile apps and the admin call it with the user's Supabase access token.

## The contract

- **Source:** Zod schemas in `packages/validation`, registered with `zod-to-openapi`.
- **Document:** `apps/api/openapi/openapi.json` (OpenAPI 3.1), checked in. Regenerate with `npm run openapi`, which also
  regenerates the typed client `packages/api-client` (`openapi-fetch`). CI fails if either is out of date.
- **Browse:** Swagger UI at `/docs` and the raw document at `/openapi.json` in development and staging
  (`API_DOCS_ENABLED`, off by default in production).
- Endpoint requirements for later slices: [api-requirements.md](api-requirements.md); data per screen:
  [screen-endpoint-map.md](screen-endpoint-map.md).

## Conventions

| Topic | Rule |
|---|---|
| Versioning | Everything under `/v1`. Within `/v1` changes are **additive only** (new endpoints, new optional fields, new enum values clients tolerate). A breaking change needs `/v2` running alongside `/v1` until supported app versions stop using it. CI runs `oasdiff breaking` against the last `api@` release |
| Auth | `Authorization: Bearer <Supabase access token>`. Staff routes (`/v1/admin/*`) also need an active staff record and an MFA (AAL2) session |
| Errors | `{ "error": { "code", "message", "requestId", "details?" } }`. Codes are listed in `packages/types` (`ERROR_CODES`); messages are safe to show |
| Request id | `X-Request-Id` accepted or generated, returned on every response and logged |
| Idempotency | `Idempotency-Key` required on decisions, money, claims and payouts. Same key + same body replays the stored response; same key + different body → 409 |
| Client version | Mobile apps send `X-Client: customer/1.2.0 (34) android`. When `clients.min_supported` is published, older apps get **426 `UPGRADE_REQUIRED`** (the update screens CP-17, SP-10, RP-12 must be designed first) |
| Release | Every response carries `X-Mtaani-Version: <version>+<sha>` |
| Rate limits | 300/min per IP and 120/min per user on `/v1` (Redis-backed in production); 429 with `RATE_LIMITED` |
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

Webhooks (Daraja callbacks) and realtime channels arrive with Slices C–E; see [api-requirements.md](api-requirements.md).
