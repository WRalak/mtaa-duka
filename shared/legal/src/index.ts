import { LEGAL_STATUS, LEGAL_VERSIONS } from './versions';
import { PRIVACY_POLICY_DRAFT } from './privacy';
import { TERMS_DRAFT } from './terms';

export { LEGAL_STATUS, LEGAL_VERSIONS } from './versions';

export type LegalDocumentId = 'terms' | 'privacy';

/** Facts that are not confirmed yet. Missing values render as a visible "pending confirmation" marker, never a guess. */
export interface LegalFacts {
  /** Registered legal entity name (B-18). Not confirmed: never invent one. */
  legalEntityName?: string | null;
  /** How people reach support (e.g. an email address or in-app support). */
  supportContact?: string | null;
  /** Contact for data protection requests and complaints. */
  dataProtectionContact?: string | null;
}

const TOKENS: Record<string, { key: keyof LegalFacts; pending: string }> = {
  LEGAL_ENTITY_NAME: { key: 'legalEntityName', pending: '[Registered legal entity name — pending confirmation]' },
  SUPPORT_CONTACT: { key: 'supportContact', pending: '[Support contact — pending confirmation]' },
  DATA_PROTECTION_CONTACT: { key: 'dataProtectionContact', pending: '[Data protection contact — pending confirmation]' },
};

export const DRAFT_NOTICE =
  'DRAFT — awaiting review by Kenyan legal counsel. This text is not yet an approved legal document and may change.';

export function renderLegal(template: string, facts: LegalFacts): string {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (whole, name: string) => {
    const t = TOKENS[name];
    if (!t) return whole;
    const v = facts[t.key]?.trim();
    return v ? v : t.pending;
  });
}

export function legalDocument(id: LegalDocumentId, facts: LegalFacts) {
  const src = id === 'terms' ? TERMS_DRAFT : PRIVACY_POLICY_DRAFT;
  const body = renderLegal(src.markdown, facts);
  return {
    id,
    title: src.title,
    version: LEGAL_VERSIONS[id],
    status: LEGAL_STATUS,
    legalEntityName: facts.legalEntityName?.trim() || null,
    updatedOn: src.updatedOn,
    markdown: LEGAL_STATUS === 'draft' ? `> ${DRAFT_NOTICE}\n\n${body}` : body,
  };
}
