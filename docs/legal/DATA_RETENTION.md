# Data retention and account deletion (B-14)

> **Proposed periods only.** Every period below is a **proposal for Kenyan counsel to confirm or replace** (X-1).
> Until confirmed, the apps say "Period set by law — awaiting legal confirmation" and **no retained record is
> deleted**. The legal bases named are the ones we expect counsel to consider; they have not been confirmed.
>
> **The 30-day grace period is a product behaviour, not legal approval of this retention policy** (owner, M-6).
> Account deletion and retention as a whole remain subject to Kenyan legal review.

## What happens when someone deletes their account

1. In the app (Privacy & my data → Delete my account) the signed-in person types `DELETE` to confirm.
2. The request is recorded as `scheduled` with a date **30 days** later (database check: never sooner). An SMS
   confirms it. Staff accounts cannot be deleted this way.
3. During those 30 days the person can choose **Keep my account**; the request becomes `cancelled` and nothing is
   deleted. They can still download their data.
4. On the date, the API scheduler erases or anonymises the personal data listed below, revokes sign-in, and marks the
   request `completed` with the list of kept categories. Failures are retried (up to 5 times) and then marked
   `failed` for an engineer. Requests cannot be deleted from the table, and completed or cancelled ones cannot change.
5. Every step is in the audit log. Support sees requests (with masked ids) on the admin Privacy requests page (A29).

## Deleted or anonymised at the end of the grace period

| Data | What happens |
|---|---|
| Phone number and name | Removed from the profile; the sign-in account is disabled and its phone removed |
| App settings (language, data saver, SMS updates) | Removed |
| Saved location for "tell me when it opens" (C06) | Removed |
| Roles and sign-in access | Removed; the person can no longer sign in |

## Kept after deletion, with restricted access

Kept records point to the person's internal id only — no name or phone number — and only authorised staff roles can
read them.

| Category | Why it is kept | Proposed period (for counsel) | Basis to confirm |
|---|---|---|---|
| Payment, refund and payout records | Tax and financial record-keeping | 7 years after the transaction | Tax Procedures Act 2015 (record-keeping); Companies Act 2015 (accounting records); payment-service arrangements (L-1) |
| Fraud, risk and security records | Preventing and investigating fraud | 5 years after the case closes | Data Protection Act 2019 (legitimate interest, no longer than necessary); any regulator instruction |
| Disputes and complaints | Until the matter and any appeal are closed | Until closed, then 3 years | Limitation periods; consumer-protection obligations |
| What the person agreed to, and when (consents) | Evidence of consent | Life of the account plus 3 years | Data Protection Act 2019 (demonstrating consent) |
| Security log of account actions (audit) | Security and accountability | 5 years | Internal control; Data Protection Act 2019 (security of processing) |

## Other categories still to schedule (later slices)

These have no data yet; periods must be confirmed before the slice that creates them ships.

| Category | Slice | Proposal for counsel |
|---|---|---|
| Rider GPS traces during deliveries | E | 90 days, then only the order's pickup and drop-off points |
| Identity documents and selfies (shops, riders) | B | Until verification is decided, then as required for KYC; sensitive data (L-5) |
| In-app chats | E, F | 1 year, or until any dispute closes |
| Closed investigation cases | H | With fraud records above |

## Data export

`GET /v1/me/export?app=…` returns a JSON file with the person's profile and settings, roles, consents, waitlist entry,
deletion and export requests, and their own account activity from the audit log. It is available only to the
signed-in person, limited to 10 privacy requests an hour, and each
export is recorded (`data_export_requests`) and audited. As later slices add orders, payments and chats, they are
added to the export.
