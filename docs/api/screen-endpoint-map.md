# 5 · Screen → data → endpoint map (all 110)

Numbering follows `docs/design/screens/F-*.dc.html`. "RT" = Supabase Realtime topic; "SIO" = Socket.IO; "Local" = on-device only. Slice letters refer to `docs/product/implementation-plan.md` §8.6. Screen IDs follow `docs/product/screen-register.md`.

## Customer app — Mtaani (C01–C41)

| ID | Screen | Data shown / captured | Endpoints & realtime | Slice |
|---|---|---|---|---|
| C01 | Splash | cached session, lite-mode flag | Local (secure store); `GET /v1/me` in background | A |
| C02 | Onboarding | static copy; language toggle | Local i18n | A |
| C03 | Phone number | +254 number, normalisation, terms consent | Supabase `signInWithOtp`; `POST /v1/me/consents` | A |
| C04 | OTP verification | 6-digit code, resend timer, tries left, voice fallback | Supabase `verifyOtp`; resend (rate-limited) | A |
| C05 | Location permission | GPS fix or typed estate; open-shop count | `GET /v1/coverage`, `POST /v1/me/consents` (location) | C |
| C06 | Area not served yet | served zone vs user's area, SMS opt-in | `GET /v1/coverage`, `POST /v1/waitlist` | C |
| C07 | Home | delivery place, greeting, quick-add chips, categories, last order | `GET /v1/me`, `GET /v1/me/places`, `GET /v1/catalogue`, `GET /v1/orders?limit=1` | C |
| C08 | Search & shopping request | free text → parsed lines (qty/unit/brand), note | `POST /v1/lists/parse` (+ offline parser); draft Local + `shopping_list_drafts` | C |
| C09 | Shopping categories | categories with open counts | `GET /v1/catalogue` | C |
| C10 | Common shopping items | items, units, quantity steppers | `GET /v1/catalogue/categories/:id/items` | C |
| C11 | Request summary | lines, address, accept-similar, wait window, nearby shop estimate | `GET /v1/coverage`, `POST /v1/orders` | C |
| C12 | Shop responses (claiming) | countdown, claimed count, per-item shop/price, re-offers, swap prompts | `GET /v1/orders/:id`; RT `order:{id}`; `POST …/review-now` | C |
| C13 | Available & unavailable items | lines by status, needs-decision items | `GET /v1/orders/:id`; `DELETE …/items/:itemId` | C |
| C14 | Shop quotations | per-shop groups, distance, verified badge, quote expiry | `GET /v1/orders/:id`; `DELETE …/items/:itemId` | C |
| C15 | Alternative suggestion | requested vs offered, price options, warning | `POST /v1/orders/:id/claims/:claimId/decision` | C |
| C16 | Combined order summary | per-shop totals, items, delivery fee breakdown, service fee, total | `GET /v1/orders/:id` (server-computed totals); `POST …/approve`; `POST …/cancel` | C |
| C17 | Delivery address | pin drag, saved places, gate/house, rider directions, call number | `GET/POST/PATCH /v1/me/places`; order address set on `POST …/approve` | C |
| C18 | M-Pesa checkout | total, M-Pesa number, STK wording preview | `POST /v1/orders/:id/payments` (Idempotency-Key) | D |
| C19 | Payment processing | stepper (prompt sent / PIN / confirming), timer, resend | `GET /v1/payments/:id`; RT `order:{id}`; `POST …/resend` | D |
| C20 | Payment confirmation | amount, receipt no., order ref, time, SMS receipt | `GET /v1/payments/:id`, `GET /v1/orders/:id/receipt` | D |
| C21 | Error · payment didn't go through | result-code → plain message, basket hold timer | `GET /v1/payments/:id`; retry `POST …/payments` | D |
| C22 | Payment being checked | asked vs received, receipt, case ref, actions | `GET /v1/orders/:id`; `POST …/payments/difference`; `POST …/mismatch/cancel` | D |
| C23 | Order tracking | ETA, state timeline, rider summary | `GET /v1/orders/:id`, `GET …/events`; RT `order:{id}` | E |
| C24 | Multiple shop collection | per-shop pickup status, counts, times | `GET /v1/orders/:id/events`; RT | E |
| C25 | Item can't be supplied after payment | item, amount, choice, auto-refund countdown | `POST /v1/orders/:id/items/:itemId/after-payment-choice` | E |
| C26 | Rider tracking | rider position, ETA/distance, rider profile, delivery code | SIO `/track` `rider:loc`; `GET …/delivery-code`; `POST /v1/jobs/:id/call-session` | E |
| C27 | Delivery confirmation | code, item checklist (local ticks) | `GET …/delivery-code`; RT `order.delivered`; "missing" → C34 | E |
| C28 | Ratings & reviews | rider tags, per-shop rating, comment | `POST /v1/orders/:id/ratings` | E |
| C29 | Order history | tabs All/Active/Refunds, orders | `GET /v1/orders?tab=` | C/E |
| C30 | Order details | per-shop lines, fees, paid, receipt, rider, rating | `GET /v1/orders/:id`, `GET …/receipt` | E |
| C31 | Reorder | previous lines, same-shops-first option | `POST /v1/orders/:id/reorder` | C |
| C32 | Order states & cancellation | status, reason code text, next step, refund note | `GET /v1/orders/:id` | C/E |
| C33 | Customer support | recent orders, PRD categories, channels | `GET /v1/orders?limit=`, `POST /v1/support/cases` | F |
| C34 | Refund request | supplied lines, reason, photo, amount, destination | `POST /v1/uploads`, `POST /v1/orders/:id/refund-requests` | F |
| C35 | Support case created | ref, status, owner, evidence, timeline, outcome | `GET /v1/support/cases/:ref`, `POST …/messages`; RT `user:{id}` | F |
| C36 | Notifications | inbox items | `GET /v1/notifications`, `POST …/read`; RT `user:{id}` | C |
| C37 | Account check — explain | restriction, neutral reason, ref, due date | `GET /v1/me/reviews`, `POST /v1/reviews/:ref/explanations`, `POST /v1/uploads` | H |
| C38 | Profile & settings | profile, places, M-Pesa numbers, language, data saver, SMS, notifications, privacy, delete | `GET/PATCH /v1/me`, `…/places`, `POST /v1/me/data-export`, `POST /v1/me/deletion` | A/F |
| C39 | Loading on slow data | skeleton home | same as C07 (skeleton until data) | C |
| C40 | No shop replied | closed-hours explanation, next opening, schedule send | `GET /v1/orders/:id`; `POST …/extend-wait`; `PATCH` schedule via `POST /v1/orders` `scheduledSendAt` | C |
| C41 | Offline | saved list, auto-send on reconnect | Local queue → `POST /v1/orders` on reconnect (idempotency key generated offline) | C |

## Shop app — Mtaani Duka (S01–S26)

| ID | Screen | Data | Endpoints & realtime | Slice |
|---|---|---|---|---|
| S01 | Shop onboarding | static; commission % from config | `GET /v1/catalogue` (public config subset: commission display) | B |
| S02 | Business registration | name, categories, pin, payout method | `POST /v1/shops`, `PATCH …/application` | B |
| S03 | Document verification | ID, selfie, permit, KRA PIN, per-doc status & reasons | `POST /v1/uploads`, `POST /v1/shops/:id/submit`, `GET /v1/me` (application status) | B |
| S04 | Shop dashboard | online state, sales today, orders, reply rate, new requests, to pack | `GET /v1/shops/:id/dashboard`; RT `shop:{id}` | C |
| S05 | Online / offline | presence, pause options, hours, missed-demand count | `PUT …/presence`, `PUT …/hours`, `GET …/dashboard` | C |
| S06 | Incoming requests | new/claimed/missed, timers, distance, items still free | `GET …/requests?tab=`; RT `shop:{id}` | C |
| S07 | Request details | customer's words, parsed lines, accept-similar, quote validity | `GET …/requests/:orderId`, `POST …/reject` | C |
| S08 | Item availability (claim) | per-item have/no/taken, hold timer | `POST /v1/shops/:id/claims` | C |
| S09 | Price quotation | prices, last price, customer pays vs you receive | `PUT …/claims/:claimId`, `POST …/requests/:orderId/quote` | C |
| S10 | Alternative suggestion | substitute name, qty, unit, price, note | `PUT …/claims/:claimId` (substitute) | C |
| S11 | Order acceptance | paid allocation, lines, you receive, confirm timer, rider ETA | `GET …/allocations/:aid`, `POST …/confirm`, `POST …/sold-out`; RT | E |
| S12 | Order preparation | bag label, lines, rider ETA, call rider | `GET …/allocations/:aid`, `POST …/ready`, `POST /v1/jobs/:id/call-session` | E |
| S13 | Rider collection confirmation | rider identity/photo, pickup code / QR, bag, count | `POST …/allocations/:aid/handover` | E |
| S14 | Orders | active/done/problems | `GET …/allocations?tab=` | E |
| S15 | Reply to a refund request | claim, photo, net impact, agree/explain | `GET …/refund-requests`, `POST …/:rid/response` | F |
| S16 | Sales dashboard | sales by period, chart, orders, quotes won, top items | `GET …/money/summary` | I |
| S17 | Commission breakdown | gross, commission, charges, net, per order | `GET …/money/commission` | G |
| S18 | Earnings | ready, pending, on hold, schedule, withdraw | `GET …/money/earnings`, `POST …/payouts/withdraw` | G |
| S19 | Payout history | payouts, receipts, retries | `GET …/money/payouts` | G |
| S20 | Shop employees | members, perms, invites | `GET/POST/PATCH/DELETE …/members` | B |
| S21 | Shop settings | categories, hours, radius, payout no., sound, language, documents | `PATCH …/settings`, `GET /v1/me` | B/C |
| S22 | Notifications | inbox | `GET /v1/notifications`; RT `user:{id}` | C |
| S23 | Change payout number | current/new number, owner name rule, owner OTP | `POST …/payout-destination`, `POST …/confirm-otp` | G |
| S24 | Payout paused | check steps, amount waiting, "I didn't make this change" | `GET …/money/earnings`, `POST …/report-unauthorised` | G |
| S25 | Online, no requests yet | busiest times, test bell | `GET …/dashboard` (demand hint); local sound test | C |
| S26 | Lost connection while pricing | locally saved prices, extended hold | Local draft; `POST …/quote` retry (idempotent) | C |

## Rider app — Mtaani Rider (R01–R22)

| ID | Screen | Data | Endpoints & realtime | Slice |
|---|---|---|---|---|
| R01 | Rider onboarding | requirements list | static + `POST /v1/riders` | B |
| R02 | Identity verification | per-doc status, expiry, reasons | `POST /v1/uploads`, `POST /v1/riders/me/submit`, `GET /v1/me` | B |
| R03 | Rider dashboard | earned today, deliveries, online time, readiness (battery, GPS, data), demand hint | `GET /v1/riders/me/dashboard`, `PUT …/presence` | E |
| R04 | Online — waiting for jobs | heat zones, today earnings, acceptance | `GET …/dashboard`; SIO `/rider` | E |
| R05 | Job offer | pay, pickups, distance, time, stops, countdown | FCM + SIO `offer`; `POST /v1/offers/:id/accept|skip` | E |
| R06 | Delivery accepted | stops with bag labels & handling notes, drop | `GET /v1/jobs/:id` | E |
| R07 | Collection route | route map, order of stops, pay | `GET /v1/jobs/:id` | E |
| R08 | Multiple shop stops | stop statuses (packed/packing) | `GET /v1/jobs/:id`; RT `order:{id}` | E |
| R09 | Navigation | turn-by-turn / hand-off to Google Maps | Local + `POST …/stops/:sid/arrive` | E |
| R10 | Shop collection verification | pickup code + QR, bag label, item count | `GET /v1/jobs/:id`, `POST …/stops/:sid/collect`, `POST …/missing` | E |
| R11 | Order collection summary | bags, items, collection time, handling note | `POST /v1/jobs/:id/to-customer` | E |
| R12 | Customer destination | name, address, directions, masked call/message | `GET /v1/jobs/:id`, `POST …/call-session` | E |
| R13 | Live delivery tracking | ETA, location shared, arrive (≤150 m) | SIO `/rider` `loc`; `POST …/arrived` | E |
| R14 | Customer OTP verification | 4-digit keypad, attempts | `POST /v1/jobs/:id/delivery-code` | E |
| R15 | Proof of delivery | pay, code verified time, distance from pin, photo | `POST /v1/jobs/:id/proof` | E |
| R16 | Failed delivery reporting | wait timer, calls, reason, photo | `POST /v1/uploads`, `POST /v1/jobs/:id/failed` | E |
| R17 | Earnings dashboard | period earnings, breakdown, target progress, cash out | `GET /v1/riders/me/earnings`, `POST …/cash-out` | G |
| R18 | Delivery history | jobs, pay, outcome | `GET /v1/riders/me/history` | E |
| R19 | Rider profile | rating, rates, bike, docs expiry, payout no., emergency contact, language | `GET/PATCH /v1/riders/me`, payout destination endpoints | B/G |
| R20 | Support & incident reporting | SOS, incident categories, open tickets | `POST /v1/riders/me/sos`, `POST /v1/support/incidents`, `GET /v1/support/cases` | F |
| R21 | No jobs nearby | quiet zone, busier zone suggestion | `GET …/dashboard` (demand hint) | E |
| R22 | Location is off | permission steps | Local permission check; blocks `PUT …/presence` | E |

## Admin web — Mtaani Ops (A01–A21)

| ID | Page | Data | Endpoints & realtime | Slice |
|---|---|---|---|---|
| A01 | Login | email, password, TOTP, lockout message | Supabase password + MFA; API `GET /v1/me` | A |
| A02 | Dashboard | KPIs, funnel, needs-attention, orders by hour, payments health, scorecard, zones | `GET /v1/admin/metrics/overview`, `…/needs-attention`, `…/scorecard`; RT `staff:alerts` | I |
| A03 | Orders & live deliveries | live map, order panel, status tabs, filters, table, CSV | `GET /v1/admin/orders`, `…/:id`, `GET /v1/admin/live`; SIO `/ops`; actions reassign/cancel | E |
| A04 | Verification | queue, documents, automated checks, checklist, note, decision | `GET /v1/admin/verifications[/:id]`, doc URLs, `POST …/decision`, approvals | B |
| A05 | Customers | list, profile, KPIs, tabs, account help, restrictions | `GET /v1/admin/customers[/:id]`, reveal-phone, account help actions, restrictions | F |
| A06 | Shops | header, KPIs, tabs, payout change panel, details, activity | `GET /v1/admin/shops/:id`, payout-destination approve/reject, pause/restrict | B/G |
| A07 | Riders | list with filters, profile, deliveries/proofs, documents, actions | `GET /v1/admin/riders[/:id]`, suspend (+2), request document | E |
| A08 | Payments & settlements | KPIs, M-Pesa log, order money record, eligibility checks, refund approvals, tonight's settlements, commission rates | `GET /v1/admin/mpesa/transactions`, `…/orders/:id/ledger`, `…/settlements/*`, `…/refunds`, `…/config` | D/F/G |
| A09 | Support & disputes | queue tabs, case detail, evidence, outcome, conversation | `GET/PATCH /v1/admin/support/cases[/:ref]`, outcome, escalate, messages | F |
| A10 | Fraud & risk | alert counts, money on hold, cases, alerts table, by type, highest-risk accounts | `GET /v1/admin/risk/alerts`, metrics, dismiss/open case | H |
| A11 | Investigation case | summary, evidence, timeline, score breakdown, decision + 2nd approver | `GET/PATCH /v1/admin/risk/cases/:ref`, evidence, notes, decision, approvals | H |
| A12 | Signals | relationship graph, GPS anomaly detail, anomaly table | `GET …/cases/:ref/graph`, `GET /v1/admin/risk/gps-anomalies` | H |
| A13 | Neighbourhoods & categories | zone map editor, zone rules/fees, categories, common items, publish | `/v1/admin/neighbourhoods`, `…/categories`, `…/common-items`, `/v1/admin/config/*` | C |
| A14 | Analytics & reports | business health KPIs, weekly charts, scheduled reports | `GET /v1/admin/reports/:name`, schedules, exports | I |
| A15 | Staff, roles & settings | permission matrix, audit excerpt, platform settings, staff list | `GET /v1/admin/roles`, `GET /v1/admin/audit`, `/v1/admin/config/*`, `/v1/admin/staff/*` | A/I |
| A16 | Approvals inbox | tabs (waiting for me / pending / escalated / approved / rejected / mine), request detail, checks, decision note | `GET /v1/admin/approvals?view=`, `GET …/:ref`, `POST …/approve|reject|escalate`; RT `staff:alerts` | A (framework), then every slice |
| A17 | Investigation cases | case list with level, subjects, rule, investigator, money held, status, due; appeals | `GET /v1/admin/risk/cases?view=`; links to A11 | H |
| A18 | Audit log | filters (date, administrator, action/group, account, transaction), entries, detail with before/after and chain check, export | `GET /v1/admin/audit`, `GET …/:id`, `POST /v1/admin/audit/exports` | A |
| A19 | Rider verification | rider queue, documents with per-document status/expiry/reason, automated checks, decision | `GET /v1/admin/verifications?type=rider`, doc URLs, `POST …/documents/:docId/decision`, `POST …/decision` | B |
| A20 | B2C float & reconciliation | Daraja vs ledger balance, need for tonight, alert level, top-up workflow, reconciliation by stream | `GET /v1/admin/float`, `POST …/balance-check`, `POST …/topups`, `POST …/topups/:ref/executed`, `/v1/admin/reconciliation/*` | D/G |
| A21 | Funds on hold | hold register, KPIs, detail with all D-5 fields and timeline, release/outcome requests | `GET /v1/admin/holds`, `GET …/:ref`, `POST /v1/admin/holds`, `POST …/:ref/release-request`, `POST …/:ref/outcome-request` | D/G/H |
