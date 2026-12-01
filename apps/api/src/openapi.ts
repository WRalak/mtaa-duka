import { extendZodWithOpenApi, OpenApiGeneratorV31, OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import * as S from '@mtaani/schemas';
import { z } from 'zod';

extendZodWithOpenApi(z);

/** Every route registers its contract here; `pnpm openapi` writes openapi/openapi.json and regenerates the client. */
export const registry = new OpenAPIRegistry();

const bearer = registry.registerComponent('securitySchemes', 'supabaseJwt', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});
const err = { description: 'Error', content: { 'application/json': { schema: S.ErrorEnvelope } } };
const json = (schema: z.ZodType, description = 'OK') => ({
  description,
  content: { 'application/json': { schema } },
});

registry.registerPath({
  method: 'get',
  path: '/health/live',
  tags: ['health'],
  responses: { 200: json(S.HealthResponse) },
});
registry.registerPath({
  method: 'get',
  path: '/health/ready',
  tags: ['health'],
  responses: { 200: json(S.HealthResponse), 503: json(S.HealthResponse, 'Not ready') },
});
registry.registerPath({
  method: 'get',
  path: '/v1/me',
  tags: ['account'],
  security: [{ [bearer.name]: [] }],
  responses: { 200: json(S.MeResponse), 401: err },
});
registry.registerPath({
  method: 'get',
  path: '/v1/admin/approvals',
  tags: ['admin · approvals (A16)'],
  security: [{ [bearer.name]: [] }],
  request: { query: S.ApprovalListQuery },
  responses: { 200: json(z.object({ items: z.array(S.Approval) })), 401: err, 403: err },
});
registry.registerPath({
  method: 'get',
  path: '/v1/admin/approvals/{ref}',
  tags: ['admin · approvals (A16)'],
  security: [{ [bearer.name]: [] }],
  request: { params: z.object({ ref: z.string() }) },
  responses: { 200: json(S.Approval), 404: err },
});
for (const decision of ['approve', 'reject'] as const) {
  registry.registerPath({
    method: 'post',
    path: `/v1/admin/approvals/{ref}/${decision}`,
    tags: ['admin · approvals (A16)'],
    security: [{ [bearer.name]: [] }],
    request: {
      params: z.object({ ref: z.string() }),
      headers: z.object({ 'idempotency-key': z.string().min(8) }),
      body: { content: { 'application/json': { schema: S.ApprovalDecisionBody } } },
    },
    responses: { 200: json(S.Approval), 403: err, 409: err },
  });
}
registry.registerPath({
  method: 'get',
  path: '/v1/admin/audit',
  tags: ['admin · audit (A18)'],
  security: [{ [bearer.name]: [] }],
  request: { query: S.AuditQuery },
  responses: {
    200: json(z.object({ items: z.array(S.AuditEntry), nextCursor: z.number().int().nullable() })),
    403: err,
  },
});
registry.registerPath({
  method: 'get',
  path: '/v1/admin/payments/mode',
  tags: ['admin · payments'],
  security: [{ [bearer.name]: [] }],
  responses: {
    200: json(
      z.object({
        mode: S.PaymentsMode,
        movesRealMoney: z.boolean(),
        legalSignoff: z.boolean(),
        safaricomSignoff: z.boolean(),
      }),
    ),
  },
});

export function openApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'Mtaani API',
      version: '0.1.0',
      description: 'Contract-first API. Phase 0 surface; slices add resources.',
    },
    servers: [{ url: '/' }],
  });
}
