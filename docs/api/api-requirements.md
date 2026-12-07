# 4 · API requirements (contract outline, realtime and events)

**Built in Phase 0** (`apps/api`, contract in `openapi/openapi.json`, client in `packages/api-client`): `/health/live`, `/health/ready`, `GET /v1/me`, `GET /v1/admin/approvals`, `GET …/:ref`, `POST …/:ref/approve|reject`, `GET /v1/admin/audit`, `GET /v1/admin/payments/mode`; middleware for request IDs, PII-masked logging, error envelope, Zod validation, Supabase JWT auth, staff role + AAL2, rate limits, idempotency. 16 API tests.

Updated 2026-12-01 for the approved decisions (`docs/decisions/DECISION_REGISTER.md`). Section numbers keep the original 3.x numbering. New in this version: approvals with escalation (D-6), holds without automatic release (D-4, D-5), B2C float and reconciliation (D-10), audit filters and rider verification (D-7).

Contract-first: `apps/api/openapi/openapi.json` (OpenAPI 3.1) is generated from the Zod schemas in `packages/validation` (zod-to-openapi) and checked into the repo; `packages/api-client` is generated from it; CI fails on drift.

## 3.1 Conventions

- Base path `/v1`. JSON only. Money as integer **cents** plus a `display` string where shown (`"KSh 1,250"`); clients never compute totals.
- Auth: `Authorization: Bearer <Supabase JWT>`. Staff routes (`/v1/admin/*`) require `aal = aal2` (TOTP) and a `staff_role`.
- `Idempotency-Key` header **required** on: order create, claims, quotes submit, approve, payments, payment difference, job accept, delivery code, refund decisions, payouts/withdraw, ledger adjustments, config publish. Same key + different body → `409 IDEMPOTENCY_KEY_REUSED`.
- Errors: `{ "error": { "code": "ITEM_ALREADY_CLAIMED", "message": "…plain language…", "requestId": "…", "details": {…} } }`. Stable codes (excerpt): `VALIDATION_FAILED, UNAUTHENTICATED, MFA_REQUIRED, FORBIDDEN, NOT_FOUND, RATE_LIMITED, OUTSIDE_COVERAGE, CATEGORY_NOT_AVAILABLE, ORDER_STATE_CONFLICT, ITEM_ALREADY_CLAIMED, CLAIM_EXPIRED, REQUIRED_DOCUMENTS_PENDING, ROLE_NOT_ALLOWED, HOLD_ACTIVE, QUOTE_EXPIRED, APPROVAL_STALE, PAYMENT_IN_PROGRESS, PAYMENT_NOT_ALLOWED, CODE_INVALID, CODE_LOCKED, TOO_FAR_FROM_DROP, OFFER_EXPIRED, PAYOUT_INELIGIBLE, PAYOUT_ON_HOLD, APPROVAL_REQUIRED, SELF_APPROVAL_FORBIDDEN, LIMIT_EXCEEDED, IDEMPOTENCY_KEY_REUSED`.
- Pagination: cursor (`?cursor=&limit=`). Lists support `?status=` filters used by the design tabs.
- Rate limits (Redis, per user + per IP): OTP send 3/10 min, STK 5/10 min/order, claim 30/min/shop, delivery code 3 per job (hard), staff login 5/15 min/IP.

**Role legend:** `PUB` anonymous · `CUS` customer · `SHO` shop owner · `SHS` shop staff (with perm) · `RID` rider · `ANY` any signed-in user · staff: `SA` super admin, `OPS` operations manager, `FIN` finance manager, `FRA` fraud & risk investigator, `SUP` customer support, `VER` shop/rider verification · `STAFF` = any staff · `+2` = needs second approver (creates `approval_request`) · `SYS` = Daraja/IP-allowlisted.

## 3.2 Auth & account

| Method & path | Role | Purpose / screens |
|---|---|---|
| (Supabase) `signInWithOtp`, `verifyOtp` | PUB | Phone OTP (C03–C04, S01, R01). Send-SMS auth hook → SMS provider. Lockout enforced by hook + API rate limiter. |
| (Supabase) `signInWithPassword` + `mfa.challenge/verify` | staff | A01 |
| `GET /v1/me` | ANY | profile, roles, shop memberships, rider status, restrictions |
| `PATCH /v1/me` | ANY | name, language, data saver, SMS updates (C38) |
| `POST /v1/me/consents` | ANY | Terms/Privacy/location consent (C03, C05) |
| `POST /v1/me/devices` | ANY | push token + device fingerprint (signals) |
| `POST /v1/me/data-export` · `POST /v1/me/deletion` | ANY | KDPA (C38) |
| `GET/POST/PATCH/DELETE /v1/me/places[/:id]` | CUS | C17, C38 |
| `GET /v1/me/reviews` · `POST /v1/reviews/:ref/explanations` · `POST /v1/appeals` | ANY | C37, appeals |

## 3.3 Customer: coverage, catalogue, orders, payments

| Method & path | Role | Purpose / screens |
|---|---|---|
| `GET /v1/coverage?lat=&lng=` | PUB | served? neighbourhood, open shop count (C05, C06) |
| `POST /v1/waitlist` | PUB/CUS | "Tell me when it opens" (C06) |
| `GET /v1/catalogue?neighbourhoodId=` | PUB | categories + open counts (C07, C09) |
| `GET /v1/catalogue/categories/:id/items` | PUB | common items (C10) |
| `POST /v1/lists/parse` | CUS | free text → lines (C08); same parser bundled offline |
| `POST /v1/orders` | CUS | create request from lines + place + options (C11); `scheduledSendAt` (C40) |
| `GET /v1/orders` · `GET /v1/orders/:id` | CUS | history (C29), detail (C30), live state (C12–C16, C23) |
| `GET /v1/orders/:id/events` | CUS | timeline (C23, C24) |
| `POST /v1/orders/:id/review-now` | CUS | stop waiting, review what's ready (C12) |
| `POST /v1/orders/:id/extend-wait` | CUS | "Keep waiting 10 more min" (C40) |
| `DELETE /v1/orders/:id/items/:itemId` | CUS | remove item pre-payment (C13, C14, C16) |
| `POST /v1/orders/:id/claims/:claimId/decision` | CUS | accept/decline substitute or variant (C15) |
| `POST /v1/orders/:id/approve` | CUS | lock basket → approval snapshot (C16) |
| `POST /v1/orders/:id/cancel` | CUS | free cancel before payment (C16, C32) |
| `POST /v1/orders/:id/payments` | CUS | STK push for current approval (C18) |
| `GET /v1/payments/:id` | CUS | status for C19–C22 (plus Realtime) |
| `POST /v1/payments/:id/resend` | CUS | "Resend" (C19) |
| `POST /v1/orders/:id/payments/difference` | CUS | pay difference after mismatch (C22) — decision B-9 |
| `POST /v1/orders/:id/mismatch/cancel` | CUS | cancel & refund received amount (C22) |
| `POST /v1/orders/:id/items/:itemId/after-payment-choice` | CUS | refund vs re-offer (C25) |
| `GET /v1/orders/:id/delivery-code` | CUS | 4-digit code (C26, C27) |
| `POST /v1/orders/:id/ratings` | CUS | C28 |
| `POST /v1/orders/:id/reorder` | CUS | new request from old lines, same shops first (C31) |
| `GET /v1/orders/:id/receipt` | CUS | PDF receipt (C30) |
| `POST /v1/orders/:id/refund-requests` · `GET /v1/refund-requests/:id` | CUS | C34 |
| `POST /v1/uploads` | ANY | signed upload URL (refund photo, documents, proofs) — scoped bucket/purpose |
| `GET /v1/notifications` · `POST /v1/notifications/read` | ANY | C36, S22 |
| `POST /v1/support/cases` · `GET /v1/support/cases[/:ref]` · `POST /v1/support/cases/:ref/messages` | ANY | C33, C35, R20 |

## 3.4 Shop (Mtaani Duka)

| Method & path | Role | Purpose / screens |
|---|---|---|
| `POST /v1/shops` · `PATCH /v1/shops/:id/application` · `POST /v1/shops/:id/submit` | ANY→SHO | registration (S02), documents (S03) |
| `POST /v1/shop-invites/:code/accept` | ANY | "I work at a shop already" (S01) |
| `GET /v1/shops/:id/dashboard` | SHO/SHS | S04 |
| `PUT /v1/shops/:id/presence` | SHO/SHS | online/offline/pause (S05) |
| `PUT /v1/shops/:id/hours` · `PATCH /v1/shops/:id/settings` | SHO | S05, S21 |
| `GET /v1/shops/:id/requests?tab=new|claimed|missed` | SHO/SHS | S06 |
| `GET /v1/shops/:id/requests/:orderId` | SHO/SHS | S07 (customer phone never returned) |
| `POST /v1/shops/:id/requests/:orderId/reject` | SHO/SHS | S07 |
| `POST /v1/shops/:id/claims` | SHO/SHS | claim items → per-item `claimed | taken` (S08) |
| `PUT /v1/shops/:id/claims/:claimId` | SHO/SHS | price / substitute (S09, S10) |
| `POST /v1/shops/:id/requests/:orderId/quote` | SHO/SHS | send quote (S09); fails `CLAIM_EXPIRED` if hold lapsed (S26) |
| `DELETE /v1/shops/:id/claims/:claimId` | SHO/SHS | release |
| `GET /v1/shops/:id/allocations?tab=active|done|problems` | SHO/SHS | S14 |
| `POST /v1/shops/:id/allocations/:aid/confirm` | SHO/SHS | "Yes, I'll pack it" (S11) |
| `POST /v1/shops/:id/allocations/:aid/sold-out` | SHO/SHS | "Something sold out" (S11) |
| `POST /v1/shops/:id/allocations/:aid/ready` | SHO/SHS | S12, S14 |
| `POST /v1/shops/:id/allocations/:aid/handover` | SHO/SHS | pickup code or QR (S13) |
| `GET /v1/shops/:id/refund-requests` · `POST …/:rid/response` | SHO/SHS | S15 |
| `GET /v1/shops/:id/money/summary?period=` | SHO/SHS(see_money) | S16 |
| `GET /v1/shops/:id/money/commission?period=` | SHO/SHS(see_money) | S17 |
| `GET /v1/shops/:id/money/earnings` · `GET …/payouts` | SHO/SHS(see_money) | S18, S19 |
| `POST /v1/shops/:id/payouts/withdraw` | SHO | "Withdraw now" (S18) — decision B-8 |
| `POST /v1/shops/:id/payout-destination` · `POST …/confirm-otp` · `POST …/report-unauthorised` | SHO | S23, S24 |
| `GET/POST/PATCH/DELETE /v1/shops/:id/members[/:uid]` | SHO | S20 |

## 3.5 Rider

| Method & path | Role | Purpose / screens |
|---|---|---|
| `POST /v1/riders` · `POST /v1/riders/me/submit` | ANY→RID | R01, R02 |
| `GET /v1/riders/me/dashboard` | RID | R03, R04, R21 (demand hint) |
| `PUT /v1/riders/me/presence` | RID | go online (requires location permission + fresh fix; R22) / offline |
| `GET /v1/riders/me/offers/current` | RID | R05 |
| `POST /v1/offers/:id/accept` · `POST /v1/offers/:id/skip` | RID | R05 → R06 |
| `GET /v1/jobs/:id` | RID | R06–R13 (route, stops, masked customer contact) |
| `POST /v1/jobs/:id/stops/:sid/arrive` · `…/collect` · `…/missing` | RID | R08–R10 |
| `POST /v1/jobs/:id/to-customer` | RID | R11 |
| `POST /v1/jobs/:id/arrived` | RID | geofence ≤ arrive radius (R13) |
| `POST /v1/jobs/:id/delivery-code` | RID | code + location (R14) → R15 |
| `POST /v1/jobs/:id/proof` | RID | optional photo (R15) |
| `POST /v1/jobs/:id/failed` | RID | R16 |
| `POST /v1/jobs/:id/call-session` | RID/CUS | masked call (R12, C26) — decision T-6 |
| `GET /v1/riders/me/earnings?period=` · `GET /v1/riders/me/history` | RID | R17, R18 |
| `POST /v1/riders/me/cash-out` | RID | R17 — decision B-8 |
| `PATCH /v1/riders/me` · payout destination endpoints as for shops | RID | R19 |
| `POST /v1/riders/me/sos` | RID | R20 emergency — decision B-16 |
| `POST /v1/support/incidents` | RID | R20 |

## 3.6 Admin (Mtaani Ops) — all require staff + AAL2

| Resource | Endpoints | Roles (from A15 matrix) |
|---|---|---|
| Dashboard | `GET /v1/admin/metrics/overview?range=`, `GET …/needs-attention`, `GET …/scorecard` | STAFF |
| Orders & live | `GET /v1/admin/orders`, `GET …/:id`, `GET …/:id/ledger` (money record), `GET /v1/admin/live` (+ socket `ops`), `POST …/:id/reassign-rider`, `POST …/:id/cancel-and-refund` | view: SA OPS SUP FIN FRA · actions: OPS SA (refund part per limit) |
| Verification (A04, A19) | `GET /v1/admin/verifications?type=shop|rider`, `GET …/:id`, `GET …/:id/documents/:docId/url` (audited), `POST …/:id/documents/:docId/decision` (approve / reject + reason shown to applicant), `POST …/:id/decision` (approve — refused with `REQUIRED_DOCUMENTS_PENDING` unless every required document is approved / ask_changes / reject `+2`) | VER SA |
| Customers | `GET /v1/admin/customers`, `GET …/:id`, `POST …/:id/reveal-phone` (audited), `POST …/:id/resend-otp`, `POST …/:id/move-number` (`+2` OPS), `POST …/:id/sign-out-all`, `POST …/:id/restrictions` (`+2`) | per A15 |
| Shops / riders | `GET /v1/admin/shops[/:id]`, `POST …/:id/pause`, `POST …/:id/restrictions` (`+2`), `POST …/:id/payout-destination/:did/approve|reject`; same for `/riders` + `POST …/:id/suspend` (`+2`), `POST …/:id/request-document` | OPS SA (freeze/hold `+2` with FRA) |
| Payments | `GET /v1/admin/mpesa/transactions`, `POST /v1/admin/mpesa/reconcile`, `POST /v1/admin/mpesa/unmatched/:id/resolve` | FIN SA |
| Refunds | `GET /v1/admin/refunds`, `POST …/:id/decision` (shop pays / Mtaani pays / partial / decline; above limit `+2`) | SUP (≤ limit) FIN OPS SA |
| Commission & fees | `GET/PUT /v1/admin/config/:key` (draft) → `POST /v1/admin/config/publish` (`+2` Finance) | FIN (SA with FIN) |
| Settlements | `GET /v1/admin/settlements/batches`, `GET …/:id` (per-payee eligibility checks), `POST …/run`, `POST …/payouts/:id/retry` | FIN SA |
| Holds (A21) | `GET /v1/admin/holds?status=&trigger=&account=`, `GET …/:ref` (record + timeline), `POST /v1/admin/holds` (manual hold → approval `+2`, case ref required; automatic holds are created only by the risk/reconciliation services after `evaluateAutoHold` passes on verified evidence, D-16), `POST …/:ref/release-request` (→ approval `+2`), `POST …/:ref/outcome-request` (keep / convert to refund / convert to loss → approval `+2`). **No endpoint or job releases a hold without an approved request.** | request: OPS FRA FIN SA · approve: FIN SA (≠ requester) |
| B2C float & reconciliation (A20) | `GET /v1/admin/float` (latest Daraja balance, ledger balance, difference, next-batch need, alert level), `POST /v1/admin/float/balance-check`, `POST /v1/admin/float/topups` (amount, source, destination, reason, evidence uploads → approval `+2` by a separate finance approver), `POST …/topups/:ref/executed` (bank reference; signatory), `POST /v1/admin/statements` (daily Paybill/B2C/bank statement import), `GET /v1/admin/reconciliation/runs`, `POST …/runs` (on demand), `POST …/items/:id/resolve` (→ approval `+2` when it posts to the ledger) | FIN SA |
| Ledger | `GET /v1/admin/ledger/accounts`, `GET …/entries`, `POST /v1/admin/ledger/adjustments` (`+2`) | FIN SA |
| Support & disputes | `GET /v1/admin/support/cases`, `PATCH …/:ref` (assign/status), `POST …/:ref/messages` (internal flag), `POST …/:ref/outcome`, `POST …/:ref/escalate` | SUP OPS SA |
| Fraud & risk (A10–A12, A17) | `GET /v1/admin/risk/cases?view=open|unassigned|escalated|awaiting_approval|decided|appeals&level=&investigator=&due=`, `GET /v1/admin/risk/alerts`, `POST …/:id/dismiss`, `POST /v1/admin/risk/cases`, `GET/PATCH …/cases/:ref`, `POST …/evidence`, `POST …/notes`, `POST …/decision` (severe `+2`), `GET …/cases/:ref/graph`, `GET /v1/admin/risk/gps-anomalies`, `GET/PUT /v1/admin/risk/rules` (`+2`) | FRA SA (OPS read) |
| Coverage & catalogue | `GET/POST/PATCH /v1/admin/neighbourhoods` (GeoJSON), `…/categories`, `…/common-items` (reorder), publish via config approval | OPS SA (fees `+` FIN) |
| Reports | `GET /v1/admin/reports/:name?range=`, `POST /v1/admin/reports/schedules`, `GET /v1/admin/exports/:id` | per A15 "Export data" (masked for OPS/FRA) |
| Staff & roles | `GET /v1/admin/staff`, `POST …/invite`, `PATCH …/:id/role` (`+2`), `POST …/:id/deactivate`, `GET /v1/admin/roles` | SA |
| Approvals (A16) | `GET /v1/admin/approvals?view=waiting_for_me|pending|escalated|approved|rejected|requested_by_me&type=&requester=&from=&to=`, `GET …/:ref` (payload, checks, linked hold/case/order), `POST …/:ref/approve` and `…/reject` (decision note required; `SELF_APPROVAL_FORBIDDEN` if decider = requester; `ROLE_NOT_ALLOWED` if decider lacks `required_role`), `POST …/:ref/escalate`, `POST …/:ref/cancel` (requester only, while pending). Approve executes the action in the same transaction. | per action's `required_role`; never the requester |
| Audit (A18) | `GET /v1/admin/audit?from=&to=&actor=&actorKind=&action=&actionGroup=&accountType=&accountId=&transaction=&cursor=`, `GET …/:id` (before/after, approval link, chain check), `POST /v1/admin/audit/exports` (masked CSV; export itself audited) | SA, FRA (all); other staff: own actions |

## 3.7 Webhooks (SYS)

`POST /webhooks/daraja/:env/:secret/stk` · `…/b2c/result` · `…/b2c/timeout` · `…/txn-status/result` · `…/balance/result` (Account Balance, D-10) · (`…/c2b/validation`, `…/c2b/confirmation` only if manual Paybill payments are enabled — decision B-9). Each: IP allowlist → store raw → 200 immediately → enqueue `mpesa.process` (jobId = CheckoutRequestID/ConversationID → dedupe) → idempotent handler.

## 3.8 Realtime & events

**Domain events** (written to `order_events` / `outbox` in the same tx; the worker relays outbox → BullMQ, FCM, SMS, risk engine):

`order.created, order.items_offered, claim.created, claim.expired, claim.quoted, item.reoffered, order.window_closed, order.awaiting_approval, claim.substitute_proposed, order.approved, order.cancelled, payment.stk_sent, payment.verified, payment.failed, payment.mismatch, payment.duplicate_reference, allocation.confirmed, allocation.sold_out, allocation.ready, job.searching, job.offered, job.accepted, job.reassigned, pickup.collected, pickup.item_missing, order.on_the_way, rider.arrived, delivery.code_failed, delivery.code_locked, order.delivered, delivery.failed, refund.requested, refund.decided, refund.paid, payout.initiated, payout.succeeded, payout.failed, payout_destination.changed, risk.alert_raised, case.decided, restriction.imposed`.

**Supabase Realtime (private broadcast) topics**

| Topic | Subscribers | Payload (hint only) |
|---|---|---|
| `order:{orderId}` | customer, allocated shops (filtered view), rider, staff | `{type, status, at}` → client refetches `GET /v1/orders/:id` |
| `shop:{shopId}` | shop members | new request, claim taken by other shop, paid allocation, refund request |
| `user:{userId}` | that user | notifications inbox, restriction/review |
| `staff:alerts` | staff AAL2 | needs-attention counters (A02 sidebar counts) |

**Socket.IO namespaces** (JWT auth on handshake, Redis adapter)

| Namespace / event | Direction | Notes |
|---|---|---|
| `/rider` `loc` `{lat,lng,acc,speed,heading,mock,ts}[]` | rider → server | batched; validated; Redis GEO; sampled to `rider_locations` |
| `/rider` `offer` | server → rider | mirrors FCM; ack within TTL |
| `/track` `join {orderId}` → `rider:loc` | server → customer | only when order is `being_collected`/`on_the_way` and caller is the customer |
| `/ops` `live:loc`, `live:job` | server → staff | A03 map; zone rooms |

**BullMQ queues/jobs**: `requests.fanout`, `requests.window_close` (delayed), `claims.expire` (delayed, jobId=claimId), `claims.sweep` (repeat 30 s), `quotes.expire`, `payments.query` (delayed 45 s/2 m/5 m), `payments.expire`, `payments.reconcile` (daily), `allocations.confirm_timeout`, `jobs.offer_timeout` (delayed, jobId=offerId), `jobs.search_deadline`, `orders.post_payment_choice_timeout`, `ledger.release_escrow`, `settlements.run` (cron, config), `payouts.result_timeout`, `payouts.retry`, `refunds.disburse`, `risk.evaluate` (per event), `risk.batch` (hourly), `notify.push`, `notify.sms_fallback`, `reports.refresh`, `reports.scheduled`, `approvals.escalate` (past due → escalated), `float.balance_check` (schedule + before each batch), `reconcile.stk`, `reconcile.b2c`, `reconcile.float`, `docs.expiry_reminders`, `privacy.export`, `privacy.delete`.

## 3.9 Risk rules (initial set, thresholds in `risk_rules.params`)

| Code | Signal | Source |
|---|---|---|
| R-01 | Failed STK burst (attempts, distinct numbers, per device) | payment_intents |
| R-02 | Shared device across accounts (≥ N accounts per fingerprint) | devices |
| R-03 | Delivery code entered far from pin | delivery_attempts |
| R-04 | GPS jump (implied speed) / mock location | rider_locations |
| R-05 | Shop–rider pairing concentration | delivery_jobs |
| R-06 | Quoted price ≫ area median (per common item/unit) | item_claims |
| R-07 | Refund cluster (rate vs area, count in window) — code used on A11 | refunds |
| R-08 | Amount mismatch | mpesa_transactions |
| R-09 | Duplicate receipt reference | mpesa_callbacks_raw |
| R-10 | Payout destination changed shortly before settlement | payout_destinations |
| R-11 | Unusual staff actions (refund volume vs own baseline, commission/payout edits, mass phone reveals) | audit_log |
| R-12 | New account + high-value "not received" claim | refunds, profiles |

Each alert stores `score` (0–100), `level` from thresholds, and `reasons[]` with each contributing signal and its points (A11 breakdown). Alerts never act on their own except automatic temporary holds on verified evidence of a D-16 condition (payment-integrity failure, account compromise, payout-destination compromise, coordinated fraud, legal instruction). High alerts set `required_response = verify`. See `docs/fraud/FRAUD_AND_RISK.md`.
