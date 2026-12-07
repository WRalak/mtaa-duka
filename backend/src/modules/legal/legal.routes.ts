import { legalDocument } from '@mtaani/legal';
import { LegalDocumentId } from '@mtaani/validation';
import { Router, type RequestHandler } from 'express';
import type { AppDeps } from '../../config/deps';

/**
 * /v1/public/legal/:id — Terms of Service and Privacy Policy (CP-14), readable before sign-in. DRAFTS until Kenyan
 * counsel approves (B-18): the document says so and the apps show the draft banner. The legal entity name and
 * contacts come from server configuration; unset values show as "pending confirmation", never a guess.
 */
export function legalRoutes(deps: AppDeps): Router {
  const r = Router();
  r.get('/:id', ((req, res) => {
    const id = LegalDocumentId.parse(req.params.id);
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(legalDocument(id, {
      legalEntityName: deps.env.LEGAL_ENTITY_NAME ?? null,
      supportContact: deps.env.SUPPORT_CONTACT ?? null,
      dataProtectionContact: deps.env.DATA_PROTECTION_CONTACT ?? null,
    }));
  }) as RequestHandler);
  return r;
}
