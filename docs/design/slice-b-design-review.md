# Slice B design review — SP-1, SP-2, SP-7, SP-8, RP-2, AP-1

Status: **awaiting the owner's approval. Not implemented.** Slice B implementation starts only after approval (M-7).

- Frames: `docs/design/screens/F-S31…S37.dc.html`, `F-R29…R30.dc.html`, `F-A30.dc.html`. Each frame carries an
  "Awaiting approval · Slice B" badge.
- Screenshots (2×): [`previews/slice-b/`](previews/slice-b/).
- Anything not decided is shown on the frame as a dashed `[…]` marker naming the open decision. Names on the phone
  frames are the same illustrative people and shops used in the approved frames (S04, S20, A04, A06). Values in
  square brackets are placeholders, never production data.

## 1. Screenshots

| Frame | Pending ID | Screenshot |
|---|---|---|
| S31 Join a shop — invitation | SP-1 | ![S31](previews/slice-b/S31.png) |
| S32 Application in review | SP-2 | ![S32](previews/slice-b/S32.png) |
| S33 Application — changes requested | SP-2 | ![S33](previews/slice-b/S33.png) |
| S34 Application — not approved | SP-2 | ![S34](previews/slice-b/S34.png) |
| S35 Person — permissions | SP-7 | ![S35](previews/slice-b/S35.png) |
| S36 Add a person | SP-7 | ![S36](previews/slice-b/S36.png) |
| S37 Shop documents — expiring | SP-8 | ![S37](previews/slice-b/S37.png) |
| R29 Rider application in review | RP-2 | ![R29](previews/slice-b/R29.png) |
| R30 Rider application — not approved | RP-2 | ![R30](previews/slice-b/R30.png) |
| A30 Shops list | AP-1 | ![A30](previews/slice-b/A30.png) |

## 2. Screen by screen

### S31 — Join a shop (SP-1)
Reached from **"I work at a shop already"** on S01, after phone sign-in.
- Shows the invitation that matches the signed-in phone number: shop name, category, who invited them.
- Shows exactly what the person will be allowed to do (the two S20 permissions, Yes/No). Only the owner can change it,
  and the person can leave at any time.
- If there is no invitation, it explains that invitations are matched to the signed-in number.
- Actions: **Join [shop]** → S04. **Not me — decline** → back to S01.
- Open: invitation expiry (N-22).

### S32 — Application in review (SP-2)
Shown after S03 "Submit for review" and whenever the owner opens the app before approval.
- Uses the "under 24 hours" promise already on approved S03.
- Four-step progress: details, documents sent, Mtaani review (current), start selling.
- Says plainly that requests can't be received yet and an SMS will come.
- Support line uses the WhatsApp marker (A-12); nothing shows until the number exists (M-4).
- Action: **View what I sent** → S03 (read-only).

### S33 — Changes requested (SP-2)
The A04 reviewer's "Ask for changes".
- Lists only the items to fix. Each shows the reviewer's words and its own fix button.
- Accepted items are listed as OK and are kept.
- **Send again for review** is disabled until every item is fixed. It goes to the A04 "Re-submissions" queue.

### S34 — Not approved (SP-2)
The A04 "Reject (second reviewer)" outcome.
- States that two people reviewed the application and shows the reviewer's written reason with a reference number.
- What the person can do: contact Mtaani quoting the reference. Appeal and re-application wait are open (N-9, N-25).
- Explains that documents are kept with restricted access for fraud checks. The period is open (X-1).
- Links to Privacy & my data (S27, P1) for account deletion.

### S35 — Person permissions (SP-7)
Opened by tapping a person on S20. Owner only.
- The two permissions from approved S20, each with a one-line explanation of what it allows.
- **Only the owner can:** add or remove people, change the payout number, close the shop, change permissions.
  Further permissions are marked B-11.
- Shows the saved confirmation.
- **Remove [name] from the shop**: their own login stays, and their past orders stay in the shop's history.

### S36 — Add a person (SP-7)
The destination of S20's "+ Add a person".
- Name, +254 phone number, and the two permissions, then **Send invitation**, which sends an SMS. The invitee then
  sees S31.
- Shows a validation example.
- Open: one person in several shops (N-23), and the maximum number of people (N-24).

### S37 — Shop documents, expiring / re-upload (SP-8)
Reached from S21 → Documents, and from the reminder SMS or notification.
- Warning banner with the expiry date.
- The expiring document has an upload action. Other documents show their status, using the badges from S03 and R02.
- After upload the document shows "In review".
- What happens on expiry and the reminder lead time are both B-13; shown as markers, not invented.

### R29 — Rider application in review (RP-2)
Shown after R02 when all required documents are sent.
- Per-document status from the R02 list: approved, in review.
- The required set and the review time promise are open (B-13, N-26).
- Action: **View my documents** → R02.

### R30 — Rider application not approved (RP-2)
Same structure as S34, in the rider's words: the reason, a reference, contact, open appeal/wait, and document
retention.

### A30 — Shops list (AP-1)
The "Shops" sidebar entry, which today opens a single shop (A06). A30 becomes the list, and rows open A06.
- Four KPI tiles: Live, Waiting for review, Documents expiring in 30 days, Paused or restricted. Values come from
  the database; shown as `[n]`.
- Search by name, owner phone or id. Status chips and Area/Category filters and sort.
- Table columns: shop and category, area, status, masked owner phone, documents state, orders in 7 days, joined.
- Pagination, empty state, and who can see the page (B-11).
- Export CSV is listed for ops; it masks phone numbers, as the table does.

## 3. User journeys

**Shop owner — new shop**
1. S01 → phone sign-in.
2. S02 details → S03 documents → **S32 in review**.
3. Then one of three outcomes:
   - SMS "approved" → S04 online.
   - SMS "changes needed" → **S33** → fix → S32 again.
   - SMS "not approved" → **S34** → contact Mtaani.

**Shop helper — joining**
1. Owner: S20 → **S36 Add a person** → SMS invitation.
2. Helper: installs Mtaani Duka → S01 "I work at a shop already" → phone sign-in → **S31** → Join → S04, limited to
   the permissions granted.
3. Owner later: S20 → **S35** → changes permissions or removes the person.

**Shop owner — document expiry**
1. Reminder SMS or notification → S21 → **S37** → upload the renewed document → "In review".
2. Ops reviews it in A04 re-submissions → the document is OK.
3. What happens if nothing is uploaded: B-13.

**Rider — application**
1. R01 → R02 documents → **R29 in review**.
2. Then:
   - Approved → R03 onward.
   - A document is rejected or expired → R02 shows "Upload again".
   - Not approved → **R30**.

**Ops — finding a shop**
1. Sidebar Shops → **A30**.
2. Filter "Documents expiring" or "In review" → open a row → A06 detail, or the Verification queue → A04.

## 4. Business decisions still missing

None of these is invented on the frames; each shows as a `[…]` marker.

| ID | Question | Frames |
|---|---|---|
| B-13 | Rider required documents (logbook / owner letter, good-conduct timing); shop payout-limit tiers; what an expired document does (pause, payout limit) and the reminder lead time | R29, S37 |
| B-11 | Shop staff permissions beyond the two on S20; which staff roles see the admin Shops list | S35, A30 |
| N-9 | Appeal process for rejected applications | S34, R30 |
| N-22 | Staff invitation validity period; resend/cancel | S31, S36 |
| N-23 | Can one person work at more than one shop | S36 |
| N-24 | Maximum people per shop | S36 |
| N-25 | Waiting period before re-applying after rejection | S34, R30 |
| N-26 | Rider review time promise | R29 |
| X-1 | Retention period for KYC images of rejected applicants (Kenyan counsel) | S34, R30 |
| A-12 | WhatsApp support number | S32 |
| T-7 | KYC vendor; manual review for the pilot is assumed — no automatic decision appears on any frame | S32, R29 |
| L-6 | Pharmacy category only after regulatory verification | A30 |

## 5. Design-to-requirements mapping

| Requirement | Where it is met |
|---|---|
| SP-1 join an existing shop (invite acceptance, from S01) | S31; invited from S36 |
| SP-2 application pending / changes requested / rejected | S32, S33, S34 |
| SP-7 employee permission editor (S20) | S35 (edit, remove), S36 (add, invite) |
| SP-8 document expiry / re-upload (B-13) | S37 |
| RP-2 rider application pending / rejected | R29, R30 (changes requested stays on approved R02) |
| AP-1 shops list | A30 (rows open A06; queue link to A04) |
| Kenyan market: +254 numbers, SMS updates, M-Pesa | S36 phone field; SMS on S32/S37/R29; payout number owner-only on S35 |
| Kenyan market: launch categories, pharmacy gated | A30 category filter and L-6 marker |
| WhatsApp support configurable (M-4) | S32 marker; nothing shown without a number |
| Do not trust client-supplied roles | S35/S36 show permissions only; the server enforces them (Slice B implementation) |
| Do not invent business information | every open rule is a `[…]` marker (§4) |
| Retention subject to legal review (M-6) | S34/R30 cite X-1 |
| Pilot area not invented (M-2) | A30 area column shows `[Pilot area]` |

## 6. Approved designs preserved

- **No existing frame was edited.** The ten new files were generated alongside them, and `git diff` shows no
  change to any `F-*.dc.html` file that existed before.
- **Same design system as the approved frames:**
  - `mtaani.css` classes: `.ph`, `.top`, `.bd`, `.ft`, `.card`, `.bdg`, `.btn`, `.tog`, `.toast`, `.fld`/`.in`,
    `.rowt`, `.av`, `.ic`, and the admin `.adm`/`.pan`/`.tb`/`.kpis`/`.chip`.
  - Satoshi typography, colours, spacing and the dark navigation bar.
  - The A13 admin sidebar.
- **Approved content reused as given:**
  - The two S20 permissions.
  - The S03 "under 24 hours" promise.
  - The R02 document statuses and badges.
  - The A04 second-reviewer rejection.
- **Approved links not changed yet.** Two approved frames point at what becomes Slice B. S01 "I work at a shop
  already" is a placeholder link today, and S20 "+ Add a person" points at S21. Those links are left as they are.
  On approval they would point to S31 and S36; that is a one-line link change in each approved frame, made only with
  that approval.
- **Approval badge.** The A30 badge sits over the top-right of the admin header, as on the P1 admin frames (A27–A29).
