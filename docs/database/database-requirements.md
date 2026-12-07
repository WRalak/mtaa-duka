# 3 · Database requirements

**Built in Phase 0** (`infrastructure/supabase/migrations/0001_core.sql`; as-built list in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), tested in `apps/api/test/database.test.ts`): profiles, user_roles, staff_members, consents, config_values (immutable once published), approval_requests (maker ≠ checker CHECK, escalation), audit_log (append-only, hash-chained, A18 filter indexes), idempotency_keys; RLS on every table. Pilot config seeded by `20261201000200_pilot_config_seed.sql`. Everything else below is built in its slice.

Updated 2026-12-01 for the approved decisions (`docs/decisions/DECISION_REGISTER.md`): flat 8% commission with half-up rounding per shop (D-2, D-3), restricted automatic holds and no automatic release (D-4, D-5), maker-checker (D-6), B2C float monitoring and reconciliation (D-10). Section numbers below keep the original 2.x numbering.

Postgres 15 on Supabase, extensions: `postgis`, `pgcrypto`, `citext`, `pg_partman` (pings), `pgtap` (tests). All money is **`bigint` in cents** (`*_minor`), currency fixed `KES`; M-Pesa amounts are whole shillings, so payable, commission and payout amounts are whole shillings: commission is rounded **half up to the nearest KSh, per shop allocation** (D-3), enforced by `CHECK (amount_minor % 100 = 0)` on those columns. All timestamps `timestamptz`; business-day logic in `Africa/Nairobi`. Primary keys `uuid` (v7 where available). Human references are separate sequences: `MT-48213` (order), `SUP-77105`, `DSP-0412`, `PAY-20931`, `FR-1182`, `REV-1182`, `R-2291`.

## 2.1 ERD (core)

```mermaid
erDiagram
  profiles ||--o{ user_roles : has
  profiles ||--o{ devices : uses
  profiles ||--o{ saved_places : saves
  shops ||--o{ shop_members : employs
  shops ||--o{ shop_categories : sells
  shops ||--o{ payout_destinations : "paid to"
  riders ||--o{ payout_destinations : "paid to"
  neighbourhoods ||--o{ neighbourhood_categories : enables
  categories ||--o{ common_items : suggests
  orders ||--o{ order_items : requests
  orders ||--o{ order_events : timeline
  order_items ||--o{ item_offers : "offered to shop"
  order_items ||--o{ item_claims : "claimed by (one active)"
  orders ||--o{ order_approvals : "price snapshot"
  orders ||--o{ shop_allocations : "per shop"
  shop_allocations ||--o{ allocation_lines : lines
  orders ||--o{ payment_intents : "STK attempts"
  payment_intents ||--o{ mpesa_transactions : confirms
  orders ||--o| delivery_jobs : delivered_by
  delivery_jobs ||--o{ job_offers : offered
  delivery_jobs ||--o{ pickups : stops
  delivery_jobs ||--o{ delivery_attempts : "code tries"
  journal_entries ||--|{ journal_lines : "balanced lines"
  ledger_accounts ||--o{ journal_lines : posts
  payout_batches ||--o{ payouts : contains
  refund_requests ||--o{ refund_lines : items
  support_cases ||--o{ case_messages : thread
  risk_alerts }o--o{ investigation_cases : grouped
  investigation_cases ||--o{ case_evidence : evidence
  investigation_cases ||--o{ case_decisions : decided
```

## 2.2 Identity, roles, devices

| Table | Key columns | Constraints / notes |
|---|---|---|
| `profiles` | `id` = `auth.users.id`, `phone_e164`, `full_name`, `locale` (`en`/`sw`), `data_saver`, `sms_updates`, `status` (`active/restricted/deleted`), `created_at` | phone UNIQUE for non-deleted (partial index) |
| `user_roles` | `user_id`, `role` (`customer/shop_member/rider/staff`) | PK (user_id, role) |
| `staff_members` | `user_id`, `staff_role` (`super_admin/ops_manager/finance_manager/fraud_investigator/customer_support/verification`), `region_scope`, `mfa_enrolled_at`, `status` | role changes only via approved `approval_requests` |
| `consents` | `user_id`, `kind` (terms/privacy/location/marketing), `version`, `granted`, `at`, `ip` | append-only |
| `devices` | `id`, `user_id`, `app` (customer/shop/rider), `fingerprint_hash` (HMAC of Android ID + install id), `platform`, `model`, `push_token`, `last_seen_at`, `mock_location_seen` | index on `fingerprint_hash` (shared-device signal) |
| `saved_places` | `user_id`, `label`, `location geography(Point)`, `area_text`, `building_gate_house`, `rider_directions`, `contact_phone` | |
| `data_requests` | `user_id`, `kind` (export/deletion), `status`, `fulfilled_at`, `artifact_path` | KDPA |

## 2.3 Geography & catalogue

| Table | Key columns | Notes |
|---|---|---|
| `neighbourhoods` | `id`, `name`, `status` (`live/waitlist/planned/paused`), `boundary geography(MultiPolygon)`, `ordering_hours`, `timezone` | GiST index on boundary |
| `neighbourhood_zones` | sub-zones (Market, Laikipia Rd, West…) for A02/A03 filters | |
| `categories` | `id`, `slug` (`mboga_fruit, groceries, butchery, gas, water, pharmacy_otc, hardware, electronics`), `name_en`, `name_sw`, `icon` | |
| `neighbourhood_categories` | `neighbourhood_id`, `category_id`, `enabled`, `rules jsonb` (e.g. max 2×20 L per bike, OTC only) | PK pair |
| `common_items` | `category_id`, `neighbourhood_id null`, `name`, `default_unit`, `sort`, `aliases text[]` (sw/local words for parser) | no prices |
| `units` | `code` (kg, g, L, bunch, piece, dozen, cylinder_6kg…) | |
| `waitlist_entries` | `phone`, `location`, `neighbourhood_id`, `notified_at` | C06 |

## 2.4 Shops & riders

| Table | Key columns | Notes |
|---|---|---|
| `shops` | `id`, `name`, `owner_user_id`, `location geography(Point)`, `address_text`, `neighbourhood_id`, `status` (`applied/in_review/approved/rejected/paused/restricted/closed`), `request_radius_m`, `opening_hours jsonb`, `auto_online`, `request_sound`, `payout_limit_tier` | GiST on location |
| `shop_categories` | `shop_id`, `category_id` | |
| `shop_members` | `shop_id`, `user_id`, `role` (`owner/staff`), `perms` (`answer_and_pack`, `see_money`), `invite_status` | S20 |
| `shop_presence` | `shop_id`, `online`, `paused_until`, `updated_at` | written only by API |
| `riders` | `user_id`, `status`, `vehicle_reg`, `vehicle_model`, `zone_id`, `emergency_contact`, `rating`, `acceptance_rate`, `completion_rate` | |
| `rider_shifts` | `rider_id`, `online_at`, `offline_at` | |
| `verification_applications` | `id`, `subject_type` (shop/rider), `subject_id`, `status`, `assigned_to`, `submitted_at`, `decided_at`, `sla_due_at` | A04 queue |
| `verification_documents` | `application_id`, `doc_type` (`national_id_front/back, selfie_with_id, business_permit, kra_pin, driving_licence, insurance_sticker, bike_plate_photo, good_conduct, logbook_or_owner_letter`), `storage_path`, `status` (`uploaded/in_review/approved/rejected/expired`), `reason_shown_to_applicant`, `reviewed_by`, `expires_on`, `requirement` (`required/optional/undecided` from config, B-13) | per-doc status (rule 18); rider approval blocked unless every `required` doc is approved (A19) |
| `verification_checks` | `application_id`, `check` (`id_format_age`, `selfie_match`, `mpesa_name_match`, `linked_device_phone_id`, `pin_in_live_zone`, `permit_readable`), `result`, `detail`, `provider` | "inform, not decide" |
| `verification_decisions` | `application_id`, `decision`, `note`, `decided_by`, `second_reviewer`, `at` | reject requires second reviewer |

## 2.5 Orders, items, claims, allocations

| Table | Key columns | Constraints |
|---|---|---|
| `orders` | `id`, `ref`, `customer_id`, `neighbourhood_id`, `drop_location geography(Point)`, `address_snapshot jsonb`, `status order_status`, `reason_code`, `next_step`, `accept_similar`, `wait_window_s`, `window_ends_at`, `scheduled_send_at`, `current_approval_id`, `delivery_code_hash`, `delivery_code_attempts smallint`, `created_at` | CHECK `delivery_code_attempts <= 3`; CHECK `(status NOT IN ('cancelled','under_review')) OR reason_code IS NOT NULL` |
| `order_status_transitions` | `from_status`, `to_status`, `allowed_actor` (system/customer/staff) | seed data; trigger on `orders` rejects other transitions |
| `order_events` | `order_id`, `type`, `from_status`, `to_status`, `reason_code`, `actor_id`, `actor_kind`, `payload jsonb`, `at` | append-only; drives Realtime broadcast + C23 timeline |
| `order_items` | `id`, `order_id`, `raw_text`, `name`, `qty numeric`, `unit`, `category_id`, `brand_pref`, `note`, `status` (`open/held/quoted/needs_decision/accepted/unavailable/removed/not_supplied/supplied`), `offer_round` | |
| `item_offers` | `order_item_id`, `shop_id`, `round`, `offered_at`, `seen_at`, `outcome` (`claimed/rejected/missed/taken_by_other`) | S06 "Missed"; matching audit |
| `item_claims` | `id`, `order_item_id`, `shop_id`, `status` (`held/quoted/pending_customer/accepted/expired/released/declined_by_customer/superseded/sold_out`), `unit_price_minor`, `line_total_minor`, `is_substitute`, `sub_name`, `sub_qty`, `sub_unit`, `sub_note`, `hold_expires_at`, `quote_expires_at`, `customer_decision_at` | **`CREATE UNIQUE INDEX one_active_claim ON item_claims(order_item_id) WHERE status IN ('held','quoted','pending_customer','accepted')`**; CHECK substitute accepted ⇒ customer_decision_at not null |
| `order_approvals` | `id`, `order_id`, `version`, `lines jsonb`, `items_total_minor`, `delivery_fee_minor`, `service_fee_minor`, `total_minor`, `fee_config_version`, `content_hash`, `approved_at`, `expires_at` | payment intent must reference the latest approval |
| `shop_allocations` | `id`, `order_id`, `shop_id`, `status` (`awaiting_confirm/confirmed/packing/ready/handed_over/partially_supplied/cancelled/delivered`), `eligible_subtotal_minor`, `commission_rate_bp` (snapshot), `commission_config_version`, `commission_minor`, `owed_minor`, `bag_label`, `pickup_code_hash`, `confirm_due_at` | UNIQUE(order_id, shop_id); `commission_minor = round_half_up_ksh(eligible_subtotal × rate)` checked by trigger; whole-shilling CHECKs |
| `allocation_commission_history` | `allocation_id`, `reason` (`release/refund/adjustment`), `subtotal_before/after`, `commission_before/after`, `journal_entry_id`, `at` | append-only; makes every recalculation traceable (D-2) |
| `allocation_lines` | `allocation_id`, `item_claim_id`, `qty_accepted`, `qty_supplied`, `price_minor` | qty_supplied ≤ qty_accepted |
| `ratings` | `order_id`, `rater_id`, `target_type`, `target_id`, `score`, `tags text[]`, `comment` | UNIQUE per order/target |
| `shopping_list_drafts` | `user_id`, `device_id`, `lines jsonb`, `updated_at` | only client-writable table besides profile prefs (own rows) |

**Order states** (enum, exactly PRD): `waiting_for_shops → awaiting_customer_approval → awaiting_payment → being_prepared → being_collected → on_the_way → delivered`; any pre-payment state → `cancelled`; `awaiting_payment → under_review` (mismatch); `being_prepared/being_collected/on_the_way → cancelled` (no rider, all items unavailable) with automatic refund; `on_the_way → under_review` (failed delivery, code lockout); `under_review → being_prepared | cancelled | delivered` (staff only). **Reason codes** (stable, translated client-side): `customer_cancelled, no_shop_replied, all_items_unavailable, payment_timeout, payment_failed, amount_mismatch, duplicate_payment, no_rider_found, shop_sold_out_after_payment, customer_unreachable, unsafe_address, customer_refused, code_locked, risk_review, staff_cancelled` — each mapped to a `next_step` (`retry_payment, order_again, wait_for_contact, refund_in_progress, contact_support…`).

## 2.6 Payments (M-Pesa)

| Table | Key columns | Constraints |
|---|---|---|
| `payment_intents` | `id`, `order_id`, `approval_id`, `amount_minor`, `msisdn`, `account_reference` (= order ref), `idempotency_key`, `merchant_request_id`, `checkout_request_id`, `status` (`created/stk_sent/awaiting_pin/verified/failed/cancelled/timeout/mismatch/superseded`), `result_code`, `result_desc`, `expires_at`, `query_attempts` | UNIQUE(checkout_request_id); one non-terminal intent per order (partial unique) |
| `mpesa_callbacks_raw` | `id`, `kind` (stk/b2c_result/b2c_timeout/c2b/txn_status), `source_ip`, `headers jsonb`, `body jsonb`, `received_at`, `processed_at`, `processing_error` | append-only; everything stored before processing |
| `mpesa_transactions` | `receipt_number`, `direction` (in/out), `amount_minor`, `msisdn_hash`, `msisdn_masked`, `occurred_at`, `payment_intent_id`, `payout_id`, `refund_id`, `match_status` (`matched/unmatched/mismatch/duplicate`) | **receipt_number UNIQUE**; a second callback with the same receipt is recorded in `mpesa_callbacks_raw` and raises `duplicate_reference` |
| `payment_reconciliations` | `run_at`, `source` (stk_query/statement_import), `found`, `fixed`, `report` | |

## 2.7 Ledger (double entry)

| Table | Key columns | Constraints |
|---|---|---|
| `ledger_accounts` | `id`, `code`, `type` (`asset/liability/revenue/expense/equity`), `owner_type` (`platform/customer/shop/rider/order`), `owner_id`, `normal_side` | UNIQUE(code, owner_type, owner_id) |
| `journal_entries` | `id`, `kind` (posting rule name), `order_id`, `refund_id`, `payout_id`, `memo`, `idempotency_key`, `posted_at`, `created_by`, `approval_id`, `reverses_entry_id` | **UNIQUE(idempotency_key)**; no UPDATE/DELETE (trigger + REVOKE) |
| `journal_lines` | `entry_id`, `account_id`, `amount_minor` (signed: debit +, credit −) | **deferred constraint trigger: Σ amount_minor per entry = 0**; no UPDATE/DELETE |
| `account_balances` | `account_id`, `balance_minor`, `updated_at` | maintained in the same tx by trigger; nightly full recompute check |

**Chart of accounts**

| Code | Type | Owner | Meaning |
|---|---|---|---|
| `mpesa_collection` | asset | platform | Paybill/Till balance at Safaricom |
| `b2c_float` | asset | platform | B2C utility account float |
| `bank_settlement` | asset | platform | Mtaani bank account that receives Paybill settlements and funds B2C top-ups (route to confirm, S-1/S-2) |
| `payout_in_transit` | asset | platform | B2C sent, result pending |
| `customer_escrow` | liability | order | Money held for an order until delivery confirmation |
| `customer_refund_payable` | liability | customer | Refunds approved, not yet paid out |
| `unapplied_receipts` | liability | platform | Suspense: unmatched / mismatched / duplicate receipts |
| `shop_payable` | liability | shop | Owed to a shop (may go debit = shop owes Mtaani after a shop-liable refund) |
| `rider_payable` | liability | rider | Owed to a rider |
| `rev_commission` | revenue | platform | Commission on goods (rate per category) |
| `rev_service_fee` | revenue | platform | Customer service fee |
| `rev_delivery_fee` | revenue | platform | Delivery fee charged to customer |
| `exp_rider_pay` | expense | platform | Rider earnings (delivery pay, multi-stop, waiting-time, bonuses) |
| `exp_mpesa_charges` | expense | platform | B2C/STK transaction costs |
| `exp_goodwill_refunds` | expense | platform | Refunds Mtaani pays |
| `exp_fraud_losses` | expense | platform | Confirmed losses (written off by approved entry) |
| `treasury_transfer` | equity/clearing | platform | Float moves between collection and disbursement |

**Posting rules** (only these can post; each is a pure function in `apps/api/src/modules/ledger`):

| Rule | Debit | Credit | Example (MT-48213, KSh) |
|---|---|---|---|
| `payment_received` | mpesa_collection | customer_escrow[order] | 3,150 |
| `payment_unmatched` | mpesa_collection | unapplied_receipts | 1,050 (mismatch) |
| `unmatched_applied` / `unmatched_refunded` | unapplied_receipts | customer_escrow / customer_refund_payable | |
| `item_refund_pre_delivery` | customer_escrow | customer_refund_payable | 750 (C25) |
| `escrow_release_on_delivery` | customer_escrow 3,150 | shop_payable[MW] 166, [KM] 754, [JB] 690, [PG] 1,058 · rev_commission 232 (flat 8%, half up per shop) · rev_service_fee 30 · rev_delivery_fee 220 | totals must equal escrow |
| `rider_pay_accrued` | exp_rider_pay | rider_payable[KO] | 190 |
| `refund_shop_liable` | shop_payable[X] (refund − commission reversal) + rev_commission (reversal = old − recalculated commission) | customer_refund_payable | 111 + 9 → 120 (S15 sample; liability rule B-6 open) |
| `refund_platform_liable` | exp_goodwill_refunds | customer_refund_payable | |
| `refund_paid` | customer_refund_payable | b2c_float | |
| `payout_initiated` | shop_payable / rider_payable | payout_in_transit | 3,864 |
| `payout_succeeded` | payout_in_transit | b2c_float | |
| `payout_failed` | payout_in_transit | shop_payable / rider_payable | (reverses initiation) |
| `mpesa_charge` | exp_mpesa_charges | b2c_float | |
| `paybill_settlement` | bank_settlement | mpesa_collection | per bank statement line, after reconciliation |
| `float_topup_confirmed` | b2c_float | bank_settlement | only from a completed `float_transfers` request (Finance + second approver, Safaricom reference, balance check) |
| `manual_adjustment` | any | any | requires `approval_id`; original kept |

The **order money record** (A08) is a query over `journal_lines` joined to `order_approvals` and `mpesa_transactions`: asked, received, goods per shop, delivery fee, service fee, commission, owed per shop/rider, refunds, outstanding.

## 2.8 Delivery

| Table | Key columns | Notes |
|---|---|---|
| `delivery_jobs` | `id`, `order_id` UNIQUE, `rider_id`, `status` (`searching/offered/accepted/collecting/to_customer/arrived/delivered/failed/cancelled`), `route jsonb`, `pay_minor`, `pay_breakdown jsonb`, `search_deadline_at` | |
| `job_offers` | `job_id`, `rider_id`, `offered_at`, `expires_at`, `response` (`accepted/skipped/expired`) | partial unique: one open offer per job |
| `pickups` | `job_id`, `allocation_id`, `seq`, `arrived_at`, `shop_confirmed_at`, `rider_confirmed_at`, `items_counted`, `bag_label_ok`, `missing_lines jsonb` | |
| `delivery_attempts` | `job_id`, `code_ok`, `location`, `distance_from_pin_m`, `accuracy_m`, `mock_location`, `at` | max 3 failures → lock |
| `delivery_proofs` | `job_id`, `kind` (code/photo/gate_photo), `storage_path`, `at` | |
| `failed_deliveries` | `job_id`, `reason`, `waited_s`, `calls_made`, `evidence_path`, `resolution` | R16 |
| `rider_locations` | `rider_id`, `job_id`, `location`, `accuracy_m`, `speed`, `mock`, `at` | **partitioned daily**, sampled, retention per B-14 |

## 2.9 Refunds, settlements, payout destinations

| Table | Key columns | Constraints |
|---|---|---|
| `refund_requests` | `id`, `order_id`, `customer_id`, `reason` (`missing/damaged/wrong_item/short_weight/not_supplied/not_received`), `evidence_paths`, `status` (`submitted/awaiting_shop/shop_agreed/contested/decided/paid/declined`), `shop_response`, `liability` (`shop/platform/split`), `decided_by`, `approval_id`, `amount_minor` | amount > role limit ⇒ approval_id NOT NULL |
| `refund_lines` | `refund_id`, `allocation_line_id`, `qty`, `amount_minor` | ≤ supplied |
| `payout_destinations` | `payee_type`, `payee_id`, `kind` (`mpesa_phone/till/paybill`), `value_enc`, `value_masked`, `status` (`pending_owner_otp/pending_staff_check/verified/rejected`), `verified_by`, `verified_at`, `replaced_at` | one `verified` active per payee |
| `fund_holds` | `ref` H-, `amount_minor`, `subject_type` (`payout/refund/unmatched_receipt/settlement_batch`), `subject_id`, `account_type`, `account_id`, `transaction_ref`, `trigger` (`payment_integrity_failure/account_compromise/payout_destination_compromise/coordinated_fraud/legal_instruction/manual`, D-16), `reason`, `risk_alert_id`, `case_id`, `initiated_by_policy`, `initiated_by_user`, `placement_approval_id`, `status` (`held/release_requested/released/kept/converted_to_refund/converted_to_loss`), `outcome`, `placed_at`, `resolved_at`, `resolution_approval_id` | CHECK `trigger='manual'` ⇒ `initiated_by_user` and `placement_approval_id` NOT NULL; CHECK automatic triggers ⇒ `risk_rule_ref`, `initiated_by_policy` and ≥ 1 verified row in `fund_hold_evidence` (checked by trigger) and (`transaction_ref` NOT NULL or `account_wide_justification` NOT NULL); CHECK `status` in (released, converted_*) ⇒ `resolution_approval_id` NOT NULL. **No job or trigger ever releases a hold** (D-5). |
| `fund_hold_evidence` | `hold_id`, `kind` (provider_record_conflict, duplicate_processing, unauthorised_access, account_takeover, impersonation, payout_destination_changed, shared_identity, linked_transactions, legal_instruction_document), `verified`, `verified_by`, `ref`, `at` | append-only; mirrors `apps/api/src/modules/risk/auto-hold.policy.ts` |
| `fund_hold_events` | `hold_id`, `event`, `actor_id`/`policy`, `note`, `at` | append-only timeline (A21) |
| `float_transfers` | `ref` FLT-, `amount_minor`, `source_account` (bank settlement), `destination_account` (B2C float), `evidence_paths`, `reason`, `requested_by`, `approval_id`, `executed_by`, `safaricom_reference`, `status` (`requested/approved/executed/confirmed/rejected`), `balance_before_minor`, `balance_after_minor`, `journal_entry_id` | executed only after approval; confirmed only after a balance snapshot shows the increase |
| `b2c_balance_snapshots` | `taken_at`, `source` (`daraja_account_balance`), `balance_minor`, `ledger_balance_minor`, `difference_minor` | difference ≠ 0 raises an integrity alert and pauses the next batch for Finance review; it becomes a hold only on verified provider-record conflict (D-16 condition 1) |
| `statement_imports` | `source` (paybill/b2c/bank), `period`, `file_path`, `imported_by`, `line_count`, `checksum` | one per file; duplicate checksum refused |
| `reconciliation_runs` / `reconciliation_items` | run per source (callbacks, Paybill statement, bank settlement, B2C statement, float, ledger); item status (`matched/unmatched/duplicated/delayed/failed`); item: external ref, internal ref, status (`matched/unmatched/mismatch/pending`), resolution, `approval_id` | A20 |
| `payout_batches` | `id`, `payee_type`, `scheduled_for`, `status`, `totals` | |
| `payouts` | `id`, `batch_id`, `payee`, `destination_id`, `amount_minor`, `fee_minor`, `status` (`eligible/held/initiated/succeeded/failed/retrying`), `originator_conversation_id` UNIQUE, `conversation_id`, `receipt_number`, `eligibility jsonb` (snapshot of each check), `attempts` | |

## 2.10 Support, risk, audit, config

| Table | Key columns | Notes |
|---|---|---|
| `support_cases` | `ref`, `category` (PRD 7), `requester_type/id`, `order_id`, `status` (`new/in_progress/waiting_on_shop/waiting_on_customer/overdue/resolved/closed`), `owner_id`, `due_at`, `outcome`, `outcome_reason`, `linked_dispute_id` | |
| `case_messages` | `case_id`, `author_type`, `author_id`, `body`, `attachments`, `internal bool` | |
| `disputes` | `ref` DSP-, `support_case_id`, `refund_id`, `raised_by`, `status`, `decision` | |
| `risk_rules` | `code` (R-01…), `version`, `enabled`, `params jsonb`, `level_thresholds` | edits audited + approval |
| `risk_signals` | `id`, `rule_code`, `subject_type`, `subject_id`, `facts jsonb`, `weight`, `at` | |
| `risk_alerts` | `id`, `level` (`low/medium/high/critical`), `score`, `reasons jsonb`, `subjects`, `status` (`new/triaged/dismissed/in_case`), `required_response` (`record/monitor/verify/hold`), `hold_id` | `hold_id` only allowed when level = critical and the credible-risk test passed (N-1) | |
| `investigation_cases` | `ref` FR-, `title`, `level`, `status`, `investigator_id`, `reviewer_id`, `due_at`, `summary` | |
| `case_evidence` / `case_events` / `case_notes` | evidence (source, description, weight `strong/moderate/context`), timeline, notes | append-only events |
| `case_decisions` | `case_id`, `outcome` (`no_fraud/warning/restrict_refunds_90d/suspend/ban_recover`), `subjects`, `reason`, `decided_by`, `second_approver`, `approved_at` | CHECK severe outcomes ⇒ second_approver ≠ decided_by |
| `account_restrictions` | `subject_type/id`, `kind` (`refunds_manual_review/block_new_orders/suspend_jobs/suspend_account`), `reason`, `case_id`, `imposed_by`, `approved_by`, `expires_at`, `lifted_at` | user-visible (C37) |
| `explanations` / `appeals` | `ref` REV-, `subject`, `text`, `attachments`, `status`, `due_at`, `outcome` | |
| `approval_requests` | `ref` APR-, `action` (`refund.above_limit`, `hold.place`, `hold.release`, `case.decision`, `config.publish`, `ledger.adjustment`, `float.topup`, `verification.reject`, `staff.role_change`, `account.restrict`), `payload jsonb`, `payload_hash`, `reason`, `required_role`, `requested_by`, `status` (`pending/approved/rejected/escalated/cancelled`), `due_at`, `escalated_at`, `escalated_to_role`, `decided_by`, `decision_note`, `decided_at` | CHECK `decided_by <> requested_by` (D-6); decision note NOT NULL when decided; execution is atomic with approval (same tx) |
| `audit_log` | `id bigserial`, `at`, `actor_id` (null = system), `actor_kind` (`staff/system/user`), `actor_role`, `action`, `action_group`, `account_type`, `account_id`, `transaction_type`, `transaction_ref`, `before jsonb`, `after jsonb`, `approval_id`, `ip inet`, `user_agent`, `request_id`, `prev_hash`, `hash` | append-only; hash chain; logs views of sensitive data. Indexes for A18 filters: `(at)`, `(actor_id, at)`, `(action, at)`, `(action_group, at)`, `(account_type, account_id, at)`, `(transaction_ref)` |
| `config_values` | `key`, `scope_type` (`global/neighbourhood/category`), `scope_id`, `value jsonb`, `version`, `status` (`draft/pending_approval/published/superseded`), `label` (`pilot`), `effective_from`, `approval_id` | published rows immutable |
| `notifications` / `notification_deliveries` / `idempotency_keys` / `sms_messages` | inbox; per-channel delivery status; idempotency cache (key, user, route, request_hash, response, expires_at) | |

**Seeded pilot config keys** (all labelled `pilot · not final`, values from designs Z1/A13/A15): `fees.delivery.base=13000`, `fees.delivery.per_extra_pickup=3000`, `fees.delivery.per_km_over=2000` (A13 shows a pending change to 2500), `fees.delivery.free_km=2`, `fees.service=3000`, `commission.rate_bp=800` **global, flat 8% (D-2)** — per-category commission is not implemented, `timeouts.request_window_s=600`, `timeouts.claim_hold_s=180`, `timeouts.quote_valid_s=900`, `timeouts.payment_s=600`, `timeouts.shop_confirm_paid_s=120`, `timeouts.job_offer_s=30`, `timeouts.rider_search_s=1200`, `timeouts.post_payment_choice_s=300`, `delivery.code_attempts=3`, `delivery.arrive_radius_m=150`, `matching.shop_radius_m=2000`, `orders.max_shops=4`, `payouts.shop_time=21:00`, `payouts.rider_time=22:00`, `payouts.min_minor=10000`, `refunds.limits` per role (A15: 200000 without 2nd approver), `holds.auto_triggers=[critical_alert, payout_detail_change, payment_integrity, settlement_integrity]` (D-4; not editable to include High), `float.thresholds` (D-18: warning 30% / critical 15% of 7-day forecast, 48 h cover), `payments.mode` + sign-off refs (D-17), `approvals.due_s` (N-3).

## 2.11 RLS approach

- **RLS enabled on every table, default deny.** Migration CI check fails if any table in `public` lacks RLS.
- **Client roles** (`authenticated` with JWT claims added by the custom access-token hook): **SELECT-only** policies, and only where the designs need direct reads:
  - `profiles`, `saved_places`, `consents`, `notifications`, `shopping_list_drafts`: own rows (drafts and profile prefs also UPDATE own rows — no business meaning).
  - `orders`, `order_events` (customer): `customer_id = auth.uid()`; exposed through a **view** `v_customer_order_status` that omits internal columns.
  - Shop users: `v_shop_requests`, `v_shop_allocations` — rows where `shop_id = ANY(jwt.shop_ids)`; customer phone **masked** in the view; no access to other shops' claims or prices.
  - Riders: `v_rider_jobs` for their own jobs; customer phone masked (calls via masked number, decision T-6).
  - `realtime.messages`: topic-based policies (`order:{id}` for participants, `shop:{id}` for members, `staff:*` for staff with AAL2).
  - Catalogue tables (`categories`, `common_items`, live `neighbourhoods` without internal fields): readable by `anon`.
- **No client INSERT/UPDATE/DELETE** on any business table. All writes through the API.
- **API database access:** a dedicated `mtaani_api` role. Writes run in domain services with explicit authorisation checks. For read endpoints that return user-scoped data, the API runs queries with `SET LOCAL ROLE authenticated` + `request.jwt.claims` so RLS is a second line of defence against BOLA bugs.
- **Staff data** is never read directly by the admin client; the Next.js app calls the API (server-side), which checks staff role + AAL2.
- **Storage buckets** (all private): `kyc-documents` (upload via signed URL issued by API to the applicant; read by `verification`/`super_admin` via 5-min signed URLs, each view audited), `delivery-proofs`, `refund-evidence`, `case-evidence`, `reports`. Path convention `<bucket>/<owner_type>/<owner_id>/<uuid>.<ext>`; storage RLS mirrors table ownership.
- **Tests:** pgTAP suite asserts, for each role, the allowed and forbidden reads per table/view and that every write is denied.
