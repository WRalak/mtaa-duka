import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from '../../openapi';

/** Swagger UI at /docs and the contract at /openapi.json (on by default outside production: API_DOCS_ENABLED). */
export function apiDocs(): Router {
  const doc = openApiDocument();
  const r = Router();
  r.get('/openapi.json', (_req, res) => res.json(doc));
  r.use('/docs', swaggerUi.serve, swaggerUi.setup(doc, { customSiteTitle: 'Mtaani API' }));
  return r;
}
