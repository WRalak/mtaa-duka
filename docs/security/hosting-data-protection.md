# 9 · Hosting region review and data protection (D-13)

**Status: for review. No production Supabase project will be created until this is decided.** This document is an engineering input to legal and data-protection advice, not legal advice. Statements about the law are marked for confirmation by counsel or the Data Protection Officer.

## 9.1 What is being hosted
| Component | Personal data | Notes |
|---|---|---|
| Supabase Postgres | Names, phone numbers, addresses and drop pins, order history, M-Pesa receipt data, payout numbers, ledger, support and fraud case records, audit logs, device fingerprints (hashed) | Main store |
| Supabase Storage | National ID images, selfies, licences, permits, delivery and refund photos | Selfies used for identity matching may be **biometric data** → sensitive personal data under the KDPA (confirm) |
| Supabase Auth | Phone numbers, staff emails, MFA factors | |
| API, worker, Redis | All of the above in transit; rider live locations; queues | Co-locate with the database |
| Third parties | Safaricom (payments), Africa's Talking (SMS, Kenyan), Google Maps (locations, addresses), Firebase Cloud Messaging (device tokens) | Each is a separate transfer/processing arrangement |

## 9.2 Frankfurt vs Singapore
Supabase offers both regions on AWS (`eu-central-1` Frankfurt, `ap-southeast-1` Singapore).

| Criterion | Frankfurt (eu-central-1) | Singapore (ap-southeast-1) | How to confirm |
|---|---|---|---|
| **Latency from Kenya** | Kenyan international traffic mostly reaches Europe over the East African submarine cables via Marseille; Europe is usually the shorter path | Paths often go via Europe or India; expected to be longer and more variable | **Measure** before deciding: median and p95 round-trip from Safaricom and Airtel mobile data (Nairobi) to a test project in each region, over several days and peak hours (5–8 pm) |
| **Performance impact** | Each API request makes several DB round trips; API and Redis must sit in the same region as the DB, so mobile → API latency is what users feel | Same | Run the C12/C16/C19 flows against a test API in each region on a throttled 3G profile |
| **Availability** | AWS region with multiple availability zones; Supabase HA/read replicas depend on plan | Same | Confirm Supabase plan features (PITR, replicas, SLA) in writing |
| **Data location** | EU (Germany) | Singapore | Project region fixed at creation; moving later is a migration |
| **Backup location** | To be confirmed with Supabase (where daily backups and PITR WAL are stored) | Same | Written confirmation from Supabase |
| **Processing arrangements** | Supabase DPA; subprocessors include AWS; EU data protection law applies to the provider's EU operations | Supabase DPA; Singapore PDPA applies locally | Review DPA, subprocessor list, breach-notice terms, audit rights |
| **Kenyan law** | Neither region is in Kenya; the transfer rules apply either way (§9.3) | Same | Counsel |

**Engineering recommendation (subject to measurement and legal review):** Frankfurt is likely to give lower and steadier latency from Kenya. The decision should be made on the measurements and on the legal review, not on this expectation.

## 9.3 Kenya Data Protection Act 2019 — points for legal review
| Topic | Why it matters for Mtaani | To confirm |
|---|---|---|
| Cross-border transfer conditions (Part VI, ss. 48–50; Data Protection (General) Regulations 2021) | All production data will be outside Kenya | Which transfer basis applies; whether proof of safeguards must be given to the Data Commissioner |
| Sensitive personal data transfer (s. 49) | ID selfies used for matching may be biometric | Whether consent plus safeguards are required before transfer; consent wording in C03/S03/R02 |
| Processing that must stay in Kenya (s. 50; General Regulations, processing for strategic interest) | Payments-related processing could fall in a prescribed category | Whether any Mtaani processing is caught |
| Registration with the ODPC | Mtaani is a data controller (and processor for some flows) | Registration and fees; DPO appointment |
| Data protection impact assessment (s. 31) | Large-scale location tracking, identity documents, fraud profiling | DPIA required before launch (outline §9.5) |
| Automated decision-making | Risk scores — mitigated: humans decide (D-4, D-5) | Confirm the human-review design is sufficient |
| Breach notification | Obligations to the ODPC and to affected people | Incident runbook timings |
| Data subject rights | Access, correction, deletion, objection | Built in P1: in-app export (JSON) and deletion with a 30-day grace period in all three apps; admin A29; retention exceptions in [DATA_RETENTION.md](../legal/DATA_RETENTION.md), periods awaiting counsel (X-1) |

Related regulatory questions outside data protection (L-1 payments/escrow licensing, L-4 tax) are in `docs/decisions/open-decisions.md`.

## 9.4 Safeguards to put in place (whichever region)
- Signed DPAs with Supabase, Google (Maps Platform), Firebase and Africa's Talking, plus our terms with Safaricom; keep a register of subprocessors and transfer bases.
- Encryption in transit (TLS) and at rest (provider); **field-level encryption** with keys we control for payout numbers and ID numbers; documents in private buckets with short signed URLs; every document view audited.
- Data minimisation: hashed phone numbers in risk and analytics tables; masked numbers in shop/rider views and logs; GPS stored only as sampled points with a retention limit (B-14).
- Access control: RLS, staff MFA, least-privilege roles, maker-checker, audit log with hash chain.
- Retention schedule per data type (B-14), automated deletion jobs, legal holds for open cases.
- Privacy notice naming the countries and recipients of transfers; consent capture where the KDPA requires it.
- Transfer impact assessment per vendor; breach response plan with named owners.

## 9.5 Documents to prepare (owners: DPO / counsel, with engineering input)
1. Data inventory and data-flow map (this document §9.1 is the starting point).
2. DPIA covering identity verification, rider tracking, fraud detection and payments.
3. Transfer impact assessment for the chosen region and each vendor.
4. Vendor agreements and subprocessor register.
5. Privacy notice and Terms (B-18), consent texts.
6. Retention schedule (B-14) and data-subject-request procedure.
7. ODPC registration.

## 9.6 Measurement (approved, D-20)
- Two **temporary non-production** Supabase projects (Frankfurt, Singapore), fake data only, no production credentials or services; deleted afterwards with deletion confirmed.
- Tool: `tools/region-benchmark` measures HTTPS round trip, Data API reads and writes, auth sign-in, Realtime broadcast round trip, optional direct Postgres and optional API deployment; reports p50/p95/p99.
- Runbook: `docs/operations/region-benchmark.md`. It must run from a Kenyan network (Safaricom 4G at minimum, peak hours), so it cannot run from the engineering cloud container. Needs Supabase organisation access and a tester in Kenya (A-6).
- Local development continues on Supabase local / Postgres with synthetic data only.

## 9.7 Results and recommendation
*Pending the benchmark run.* Record here: date, networks and device, the comparison table from `pnpm compare`, project refs, deletion time and who confirmed deletion, then the recommendation combining measured performance with the data-protection review (§9.3–9.5). The permanent production project is created only after this section and the legal review are complete.
