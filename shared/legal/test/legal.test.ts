import { describe, expect, it } from 'vitest';
import { DRAFT_NOTICE, LEGAL_VERSIONS, legalDocument, renderLegal } from '../src';
import { PRIVACY_POLICY_DRAFT } from '../src/privacy';
import { TERMS_DRAFT } from '../src/terms';

describe('legal drafts (B-18)', () => {
  it('never invents the legal entity name: unconfirmed facts show a pending marker', () => {
    const doc = legalDocument('terms', {});
    expect(doc.legalEntityName).toBeNull();
    expect(doc.markdown).toContain('[Registered legal entity name — pending confirmation]');
    expect(doc.markdown).not.toMatch(/\{\{[A-Z_]+\}\}/);
  });

  it('uses the configured entity name once it is confirmed', () => {
    const doc = legalDocument('privacy', { legalEntityName: 'Configured Name' });
    expect(doc.markdown).toContain('**Configured Name**');
    expect(doc.legalEntityName).toBe('Configured Name');
  });

  it('is marked as a draft until counsel approves it', () => {
    for (const id of ['terms', 'privacy'] as const) {
      const doc = legalDocument(id, {});
      expect(doc.status).toBe('draft');
      expect(doc.markdown.startsWith(`> ${DRAFT_NOTICE}`)).toBe(true);
      expect(doc.version).toBe(LEGAL_VERSIONS[id]);
    }
  });

  it('covers every topic the owner listed', () => {
    const terms = TERMS_DRAFT.markdown;
    for (const h of ['Customer responsibilities', 'Shop responsibilities', 'Rider responsibilities', 'Payments and refunds',
      'Delivery and fulfilment', 'Disputes', 'Closing your account', 'complaints'])
      expect(terms.toLowerCase()).toContain(h.toLowerCase());
    const privacy = PRIVACY_POLICY_DRAFT.markdown;
    for (const h of ['What we collect', 'Location', 'Who we share it with', 'How long we keep it', 'Your rights', 'complain'])
      expect(privacy.toLowerCase()).toContain(h.toLowerCase());
  });

  it('leaves unknown tokens alone and ignores blank values', () => {
    expect(renderLegal('{{OTHER}} {{SUPPORT_CONTACT}}', { supportContact: '  ' })).toBe('{{OTHER}} [Support contact — pending confirmation]');
  });
});
