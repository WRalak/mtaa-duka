/**
 * Versions of the legal texts a person accepts at sign-up (recorded in `consents`). Light module so the apps can
 * import it without the texts. Change a version whenever the text changes.
 * Status: DRAFT — not approved by Kenyan counsel (B-18). Apps show the draft banner while status is 'draft'.
 */
export const LEGAL_VERSIONS = { terms: 'draft-2026-12-07', privacy: 'draft-2026-12-07' } as const;
export const LEGAL_STATUS: 'draft' | 'approved' = 'draft';
