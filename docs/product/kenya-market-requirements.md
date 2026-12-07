# Kenyan market requirements — traceability (2026-12-07)

The owner's "Kenyan market product requirements" brief, item by item: what already exists, where the rest is built
(slice and screens, per the [implementation plan](implementation-plan.md) and the
[assessment](../decisions/reviews/2026-12-07-production-readiness-assessment.md) §7), and what it waits on.
Decisions it settles are in the [decision register](../decisions/DECISION_REGISTER.md) §0.10 (K-1…K-9).
Approved designs and the project structure are unchanged (D-19, Q-10).

**Positioning (K-1).** Request-first, not catalogue-first: the customer describes what they need, nearby shops
confirm items and price them, the customer approves one combined order, one rider collects from several shops. This
is already the model of the approved customer frames (C08–C16) and of the API plan; nothing here changes it.

Status: **Built** · **Partly** (some pieces exist) · **Planned** (slice and screens known) · **Blocked** (needs an
owner, legal or design input first).

## Market and pilot

| Requirement | Status | Where / next | Waits on |
|---|---|---|---|
| Kenya, KES, Nairobi first | Built | `TIME_ZONE` Africa/Nairobi; `cities` seeds Nairobi (P-1); money in whole KSh (D-3) | — |
| Proposed pilot neighbourhood **Roysambu**; boundary needs approval | Partly | Entered in admin `/neighbourhoods` as a draft once the polygon is supplied; activation needs a second approver | X-4 boundary (GeoJSON) |
| One neighbourhood first; measure; expand | Built (mechanism) | Areas activated one at a time; Nairobi is never one zone (P-1) | — |
| Targets: 30 shops, 5–8 riders | Planned | Shown as targets on the pilot dashboard (A14) once onboarding exists | Slice B, I |

## Localisation

| Requirement | Status | Where / next | Waits on |
|---|---|---|---|
| Kenyan phone validation, +254 | Built | `normaliseKenyanPhone`, `PhoneInput`, API validation; any 07xx or 01xx mobile number (all networks), stored as +254… | — |
| KSh formatting | Built | `formatKsh` ("KSh 1,250"), whole shillings | — |
| English | Built | All copy | — |
| Kiswahili readiness | Partly | `profiles.locale` (`en`/`sw`) stored; switch hidden and **disabled until reviewed translations exist** (M-5). **Next:** move UI strings to per-app message catalogues so Kiswahili drops in without screen changes | Kiswahili copy (owner) |
| M-Pesa | Planned | Daraja STK Push (Paybill) + B2C, **sandbox only** (D-10, D-17) | Slice D; L-1, S-1…S-5 for production |
| Address: estate, apartment, block, floor, house, landmarks, GPS | Planned | Saved places + typed estate search (CP-1, CP-4); fields stored per place, landmark free text, pin from GPS | Slice C; designs CP-1, CP-4 |
| SMS notifications | Partly | Africa's Talking for sign-in codes, phone change, deletion and waitlist (D-9); order SMS in Slices C–E | — |
| WhatsApp customer support | Blocked | Planned as a "Chat on WhatsApp" link (`wa.me`) to Mtaani's WhatsApp Business number from Help (C33), R20 and shop help — no message content or personal data sent automatically; stays configurable and hidden until the number is supplied (M-4) | A-12 number; B-17 support hours |

## Categories

| Requirement | Status | Where / next | Waits on |
|---|---|---|---|
| Launch: groceries, fruits & vegetables, butcheries, household essentials, drinking water, cooking gas | Planned (decided K-4) | Categories become data (per area, on/off), as on A13; no code change to add one | Slice C |
| More categories later without restructuring | Planned | Same table; rules per category (e.g. water 2 × 20 L per bike, gas brand match — A13) | — |
| Pharmacy only after regulatory verification | Blocked (by design) | Category stays **off**; a pharmacy shop can't be activated without a recorded licence check | L-6 (what must be verified, with whom) |

## Customer, shop and rider experience

| Requirement | Status | Screens | Slice |
|---|---|---|---|
| Simple requests, no big catalogue | Planned | C08–C11 (common items per category, free text) | C |
| Individual shop quotes; unavailable items; substitutions approve/reject; combined total; delivery fee before payment | Planned | C12–C16 | C |
| Transparent progress; partial fulfilment | Planned | C23–C28; SP-3 | E |
| Refunds and disputes | Planned | CP-10, A09 | F (B-6) |
| Shop: large buttons, fast replies, simple price entry, availability, preparation, collection, earnings | Planned | S04–S16 (approved frames use 52–64 px buttons) | C, E, G |
| Rider: GPS + landmark directions, multi-shop pickup, instructions, poor network, retry/offline, proof of collection and delivery | Planned | R03–R16, RP-3…RP-7, RP-11 | E (B-10, B-15) |

## Commercial model

| Requirement | Status | Where | Waits on |
|---|---|---|---|
| Commission configurable; **8% proposed, subject to merchant validation** | Built (config) | `commission.rate_bp = 800` (pilot label), changed by maker-checker (K-6 updates D-2's status) | Merchant validation |
| Delivery fees transparent, configurable by area and distance | Built (per area) | `service_areas.delivery_fee_ksh`, `extra_shop_fee_ksh`, `distance_charge_*` (P1); shown before payment in C16 | Values (B-3) |

## Pilot reporting (A14)

| Metric | Source (when it exists) | Slice |
|---|---|---|
| Shops onboarded; active shops | shop applications, shop status and activity | B, I |
| Customer requests; completed and failed orders | requests, orders | C, E, I |
| Average shop response time | request sent → quote submitted | C, I |
| Rider performance; delivery time | job timestamps, proofs | E, I |
| Refunds | refunds ledger | F, I |
| Repeat customers | orders per customer | I |
| Revenue | commission + fees from the ledger | D, I |
| Contribution margin | defined (M-1): platform revenue − variable operating costs, per order, %, category, area — [contribution-margin.md](contribution-margin.md); rates from actual charges/invoices pending (M-1a); rider pay pending B-7 | I |

All metrics are per service area and per period, so one neighbourhood can be judged before the next opens.

## Order of work (unchanged plan)

P2 onboarding (Slice B) → P3 requests and quotes (C) → P4 M-Pesa sandbox (D) → P5 dispatch and delivery (E) →
P6 refunds and support (F) → P7 settlements (G) → P8 fraud and **pilot reporting** (H, I). Each slice starts when its
screens are approved (D-19) and its open decisions are answered (D-15).
