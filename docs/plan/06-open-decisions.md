# 6 · Unresolved decisions that block implementation

Each item names the slice it blocks and, where useful, a recommendation. Values already shown in the designs are listed as "design shows" — they will be seeded as **pilot · not final** config if confirmed.

## 6.1 Business decisions (PRD §10 and derived)

| ID | Decision | Design shows / context | Recommendation | Blocks |
|---|---|---|---|---|
| B-1 | **Pilot area** and its exact boundary polygon; customer-facing radius copy | Kileleshwa (Z1 marks "assumed"); sub-zones Market, Laikipia Rd, West, Gatundu Rd | Confirm Kileleshwa; supply boundary (GeoJSON) | C |
| B-2 | **Launch categories** and their rules | 8 incl. pharmacy (OTC only, "licence checked"); electronics toggled off in A13; S02 shows "Eggs & milk", "Dry goods" | Confirm list; map Eggs & milk/Dry goods into Groceries or add them; define pharmacy licence check (PPB) | B, C |
| B-3 | **Delivery fee, distance rules, service fee, commission** | Delivery KSh 130 + 30/extra pickup + 20 (or 25)/km over 2 km; service fee KSh 30; commission flat 8% vs 8/5/10% per category | Pick one commission model; confirm numbers | C, D |
| B-4 | **Rounding** of commission and payables (per line vs per shop; to whole KSh; who absorbs remainders) | S17: 180 → 166 (8% of 180 = 14.4 → 14) | Per shop allocation, round half up to whole shilling, remainder to Mtaani | D |
| B-5 | **Shop response times** and timeouts | Request window 10 min (customer-selectable), claim hold 3 min, quote valid 15 min, shop confirms paid order in 2 min, payment window ~10 min | Confirm values; define the customer's wait options and what happens when a shop misses the 2-min confirm | C, E |
| B-6 | **Cancellation & refund policy** | Free cancel before payment; post-payment item refund or re-offer, auto-refund after 5 min; refunds to paying number | Also decide: can a customer cancel after payment? refund-request window after delivery (e.g. 24 h)? who bears cost when no rider is found after shops packed? shop liability = gross or net of commission (S15 implies net)? | E, F |
| B-7 | **Rider pay and frequency** | KSh 190 for 4 pickups/2.4 km; multi-stop bonus, waiting-time pay, weekly target bonus; paid for failed trips; daily 10 pm payout | Formula as config: base + per-pickup + per-km + waiting rate; bonuses later | E, G |
| B-8 | **On-demand withdrawals** (shop "Withdraw now · KSh 15", rider "Cash out") and minimum payout | Auto daily payout; min KSh 100 | Pilot: scheduled payouts only; add on-demand later | G |
| B-9 | **Payment edge policies**: allow paying a mismatch difference (C22)? accept manual Paybill payments (C2B) at all? what happens when the payment window expires? | C22 offers "Pay the difference" and "Cancel and get KSh 1,050 back" | STK-only for pilot (mismatch then only via edge cases); difference via a second STK; on window expiry return to awaiting approval if quotes still valid, else cancel | D |
| B-10 | **Collection & delivery proof** | 3-digit pickup code + QR + bag label; 4-digit delivery code, 3 tries; arrive within 150 m; photo optional except gate drops | 4-digit pickup code; delivery code accepted only within threshold (e.g. 150 m, accuracy-adjusted); define the "customer has no phone" fallback | E |
| B-11 | **Approvers** for refunds, payout holds, restrictions, config changes | A15 matrix; refund ≤ KSh 2,000 without second approver | Adopt A15 as policy; confirm limits and SLA for approvals | A, F, G, H |
| B-12 | **Automatic temporary holds** | Design: auto-hold refunds/payouts at risk ≥ High; J1: release held money after 72 h by default. PRD: only authorised people hold; Critical may "temporarily stop the risky action" | Auto temporary hold only for Critical alerts and payout-destination changes, requiring human review within SLA; no silent auto-release — escalate instead | G, H |
| B-13 | **Verification checks** before approval | Shops: ID + selfie required, permit & KRA optional (lift payout limit to KSh 50,000/day). Riders: ID, selfie, licence class A, insurance, bike/plate photo, good conduct (optional for 30 days?), logbook/owner letter | Confirm required set per role; confirm payout-limit tiers; manual review for pilot if no KYC vendor | B |
| B-14 | **Data retention** (GPS traces, KYC images, chat/call data) vs deletion requests and financial record retention | — | Legal/DPO input under KDPA 2019 | A, E |
| B-15 | **Rider selection & routing** | Single offer with 30 s countdown; heavy/cold items last; max 4 shops per order; 20 min search → cancel | Sequential offers to best-scored rider; no multi-order batching in pilot | E |
| B-16 | **Emergency/SOS** handling | R20 shares live location with safety team + emergency contact | Name the responding team & hours; SMS to emergency contact | F |
| B-17 | **Support channels & hours** | Chat, WhatsApp, Call; 7 am–10 pm EAT | Pilot: in-app case thread + phone; WhatsApp later | F |
| B-18 | **Legal entity & STK payee name** ("MTAANI LTD"), Terms, Privacy Policy, ODPC registration | | Business/legal to provide | A, D |
| B-19 | **Re-offer rules**: can the shop whose claim expired re-claim? max re-offer rounds? | C12 "Claim expired at Duka la Amani · offered again" | Exclude the expiring shop for that item; max 2 rounds within the window | C |
| B-20 | **Gas products**: refill vs cylinder exchange (C15 shows KSh 1,150 vs 4,350) | | Model as item variants chosen by customer | C |
| B-21 | **Ordering hours & scheduled requests** per neighbourhood | 6:30 am–9:30 pm; C40 "Send at 7:30 am" | Confirm; scheduled sends in pilot? | C |

## 6.2 Technical decisions needing your input

| ID | Decision | Options / notes | Recommendation |
|---|---|---|---|
| T-1 | **SMS provider** (OTP + fallback updates), sender ID, voice OTP fallback (C04 "Call me with the code") | Africa's Talking (local, voice available), Infobip, Twilio (costly in KE) | Africa's Talking via Supabase send-SMS hook; start alphanumeric sender ID "MTAANI" registration now (lead time) |
| T-2 | **Hosting** for API/worker/admin, Redis, Supabase region | API+worker on a container host (Fly.io / Render / AWS); managed Redis with `noeviction` (BullMQ); Supabase has no Africa region — KDPA cross-border transfer safeguards needed | AWS af-south-1 or EU for API; Supabase EU; managed Redis; confirm with DPO |
| T-3 | **Daraja collection shortcode: Paybill vs Till** | Paybill carries the account reference (= order ref, as C18 shows); Till (Buy Goods) does not | **Paybill** |
| T-4 | **B2C account** for payouts/refunds; float funding process; Till/Paybill payouts (needs B2B APIs) | B2C needs its own shortcode, initiator and security credential | B2C to M-Pesa phone numbers only for pilot; documented daily float top-up with Finance approval |
| T-5 | **Maps & geocoding** | Google Maps SDK (cost) vs MapLibre + OSM tiles (lighter, low-bandwidth friendly); estate search needs a gazetteer | MapLibre + hosted tiles; Google Maps deep-link for rider navigation (R09) |
| T-6 | **Masked calls/messages** between rider, customer and shop (R12 "Call (masked)") | Africa's Talking voice proxy; or in-app call via number reveal policy | Provider-masked calls if budget allows; otherwise reveal-on-active-job only, logged |
| T-7 | **KYC vendor** for ID/selfie match, IPRS, M-Pesa name check (A04 automated checks) | Smile ID or similar; or manual-only for pilot | Manual review for pilot; automated checks shown as "not available" until a vendor is contracted |
| T-8 | **iOS** in pilot scope? | Designs are Android-first | Android only for pilot; keep iOS buildable |
| T-9 | **Satoshi font files & licence** | Fontshare (ITF Free Font License) — files not in the export | Provide/approve files; fallback Plus Jakarta Sans meanwhile |
| T-10 | **Email provider** for staff invites, password reset, scheduled reports | Postmark / Resend / SES | Any; needs `mtaani.co.ke` DNS access |
| T-11 | **Observability** | Sentry (apps+API), OpenTelemetry traces, log store | Sentry + hosted logs |
| T-12 | **Accounts & environments**: Supabase projects (dev/staging/prod), Safaricom Daraja org account, Google Play/Firebase, Expo/EAS org, domain | | You/business to own; we need access |
| T-13 | **Device fingerprinting** for shared-device signals and its consent text | Android ID + install ID, hashed with a server secret | Hash-only, disclosed in Privacy Policy |
| T-14 | **List parser** | Rule-based (units regex, common items + Swahili aliases) vs LLM-assisted | Rule-based for pilot, works offline; revisit after pilot data |
| T-15 | **Admin access hardening** beyond TOTP (IP allowlist/VPN, device trust) | | TOTP + IP rate limiting for pilot; optional allowlist |
