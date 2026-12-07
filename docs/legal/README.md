# Legal documents

> **Status: DRAFT — awaiting review by Kenyan legal counsel.** Nothing in this folder or in `shared/legal` is an
> approved legal document. Do not publish these texts as final, and do not rely on them as legal advice.
> They stay marked *draft* until counsel approves them. The 30-day deletion grace period is not legal approval of the
> retention policy (M-6).

| Item | Where | Status |
|---|---|---|
| Terms of Service | [`shared/legal/src/terms.ts`](../../shared/legal/src/terms.ts) | Draft `draft-2026-12-07` — counsel review (X-3) |
| Privacy Policy | [`shared/legal/src/privacy.ts`](../../shared/legal/src/privacy.ts) | Draft `draft-2026-12-07` — counsel review (X-3) |
| Retention schedule | [DATA_RETENTION.md](DATA_RETENTION.md) | Proposed periods — counsel to confirm (X-1) |
| Registered legal entity name | API env `LEGAL_ENTITY_NAME` | **Not confirmed** (X-2). Empty → "[Registered legal entity name — pending confirmation]" |

## How the texts reach people

The API serves both documents at `GET /v1/public/legal/{terms|privacy}` with `status: "draft"`. The apps show them
in the in-app reader (CP-14, frame C47) with a draft banner, and sign-up links open that reader. Consent records the
version people saw (`LEGAL_VERSIONS` in `shared/legal/src/versions.ts`), so a later approved version can ask for
consent again.

Placeholders in the text (`{{LEGAL_ENTITY_NAME}}`, `{{SUPPORT_CONTACT}}`, `{{DATA_PROTECTION_CONTACT}}`) are filled
from API environment variables. A blank value renders as a visible "pending confirmation" marker, never a guess.
Bracketed notes in the drafts (e.g. "[L-1]", "[B-6]") point to decisions that are still open and that the final text
depends on.

## Topics covered (B-18)

Both drafts together cover: customer, shop and rider responsibilities; payments and refunds; delivery and
fulfilment; disputes; personal data collection and processing; location tracking; third-party providers; account
deletion and data retention; data subject rights; complaints and support.

## When counsel approves

1. Replace the draft text in `shared/legal/src/terms.ts` and `privacy.ts` with the approved text.
2. Set `LEGAL_STATUS = 'approved'` and bump both entries in `LEGAL_VERSIONS` (`shared/legal/src/versions.ts`).
3. Set `LEGAL_ENTITY_NAME`, `SUPPORT_CONTACT` and `DATA_PROTECTION_CONTACT` on the API.
4. Update the retention periods in `backend/src/modules/accounts/retention.ts` and [DATA_RETENTION.md](DATA_RETENTION.md).
5. Record the approval in the [decision register](../decisions/DECISION_REGISTER.md) (close X-1…X-3).
