import { extendZodWithOpenApi, OpenApiGeneratorV31, OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import * as S from '@mtaani/validation';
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
  responses: { 200: json(z.object({ items: z.array(S.Approval), nextCursor: z.string().nullable() })), 400: err, 401: err, 403: err },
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


// ---------------------------------------------------------------- Slice A
const sec = [{ [bearer.name]: [] }];
const body = (schema: z.ZodType) => ({ content: { 'application/json': { schema } } });
const Me = S.MeResponse.extend({ profile: S.MeResponse.shape.profile, refreshSession: z.boolean().optional() });
registry.registerPath({ method: 'patch', path: '/v1/me', tags: ['account'], security: sec, request: { body: body(S.UpdateProfileBody) }, responses: { 200: json(Me), 400: err } });
registry.registerPath({ method: 'post', path: '/v1/me/register', tags: ['account'], security: sec, request: { body: body(S.RegisterBody) }, responses: { 200: json(Me), 403: err, 409: err } });
registry.registerPath({ method: 'post', path: '/v1/me/consents', tags: ['account'], security: sec, request: { body: body(S.ConsentBody) }, responses: { 204: { description: 'Recorded' } } });
registry.registerPath({ method: 'post', path: '/v1/me/phone-change/check', tags: ['account'], security: sec, request: { body: body(S.PhoneChangeCheckBody) }, responses: { 200: json(z.object({ ok: z.boolean(), newPhoneMasked: z.string() })), 409: err } });
registry.registerPath({ method: 'post', path: '/v1/me/phone-change/complete', tags: ['account'], security: sec, responses: { 200: json(z.object({ phoneMasked: z.string(), oldNumberNotified: z.boolean() })), 409: err } });
registry.registerPath({ method: 'get', path: '/v1/staff/me/invitation', tags: ['staff · self'], security: sec, responses: { 200: json(z.object({ fullName: z.string().nullable(), email: z.string().nullable(), role: S.StaffRole, region: z.string().nullable(), invitedBy: z.string().nullable() })), 403: err } });
registry.registerPath({ method: 'post', path: '/v1/staff/me/activate', tags: ['staff · self'], security: sec, responses: { 200: json(z.object({ refreshSession: z.boolean() })), 403: err } });
registry.registerPath({ method: 'get', path: '/v1/staff/me/security', tags: ['staff · self (A26)'], security: sec, responses: { 200: json(S.SecurityView) } });
registry.registerPath({ method: 'post', path: '/v1/staff/me/sessions/sign-out-others', tags: ['staff · self (A26)'], security: sec, responses: { 200: json(z.object({ ended: z.number() })) } });
registry.registerPath({ method: 'delete', path: '/v1/staff/me/sessions/{id}', tags: ['staff · self (A26)'], security: sec, request: { params: z.object({ id: z.string() }) }, responses: { 200: json(z.object({ ended: z.number() })), 409: err } });
registry.registerPath({ method: 'get', path: '/v1/admin/staff', tags: ['admin · staff (A15, A22)'], security: sec, responses: { 200: json(z.object({ items: z.array(S.StaffMember) })) } });
registry.registerPath({ method: 'get', path: '/v1/admin/staff/invites', tags: ['admin · staff (A15, A22)'], security: sec, responses: { 200: json(z.object({ items: z.array(S.StaffMember) })) } });
registry.registerPath({ method: 'post', path: '/v1/admin/staff/invites', tags: ['admin · staff (A15, A22)'], security: sec, request: { headers: z.object({ 'idempotency-key': z.string().min(8) }), body: body(S.StaffInviteBody) }, responses: { 201: json(S.StaffInviteResult), 202: json(S.StaffInviteResult), 409: err } });
registry.registerPath({ method: 'delete', path: '/v1/admin/staff/invites/{userId}', tags: ['admin · staff (A15, A22)'], security: sec, request: { params: z.object({ userId: z.string() }) }, responses: { 204: { description: 'Revoked' } } });
registry.registerPath({ method: 'post', path: '/v1/admin/staff/{userId}/mfa-reset', tags: ['admin · staff (A15, A22)'], security: sec, request: { params: z.object({ userId: z.string() }), headers: z.object({ 'idempotency-key': z.string().min(8) }), body: body(S.MfaResetBody) }, responses: { 202: json(z.object({ status: z.literal('approval_required'), approval: S.Approval })) } });

// ---------------------------------------------------------------- P1
const idem = z.object({ 'idempotency-key': z.string().min(8) });
const id = z.object({ id: z.string() });
registry.registerPath({ method: 'get', path: '/v1/public/app-release', tags: ['public'], request: { query: S.ReleaseQuery }, responses: { 200: json(S.ReleaseStatus), 400: err } });
registry.registerPath({ method: 'get', path: '/v1/public/legal/{id}', tags: ['public'], request: { params: z.object({ id: S.LegalDocumentId }) }, responses: { 200: json(S.LegalDocument), 400: err } });
registry.registerPath({ method: 'get', path: '/v1/coverage', tags: ['customer · coverage (C05, C06)'], security: sec, request: { query: S.CoverageQuery }, responses: { 200: json(S.CoverageResponse), 403: err } });
registry.registerPath({ method: 'put', path: '/v1/coverage/waitlist', tags: ['customer · coverage (C05, C06)'], security: sec, request: { body: body(S.WaitlistBody) }, responses: { 200: json(z.object({ onWaitlist: z.boolean() })) } });
registry.registerPath({ method: 'get', path: '/v1/me/deletion', tags: ['account · deletion and export (CP-13)'], security: sec, responses: { 200: json(S.DeletionStatus) } });
registry.registerPath({ method: 'post', path: '/v1/me/deletion', tags: ['account · deletion and export (CP-13)'], security: sec, request: { body: body(S.DeletionRequestBody) }, responses: { 201: json(S.DeletionStatus), 400: err, 403: err, 409: err } });
registry.registerPath({ method: 'delete', path: '/v1/me/deletion', tags: ['account · deletion and export (CP-13)'], security: sec, responses: { 200: json(S.DeletionStatus), 409: err } });
registry.registerPath({ method: 'get', path: '/v1/me/export', tags: ['account · deletion and export (CP-13)'], security: sec, request: { query: z.object({ app: z.enum(['customer', 'shop', 'rider']) }) }, responses: { 200: { description: 'Personal data export (JSON attachment)', content: { 'application/json': { schema: z.record(z.string(), z.unknown()) } } }, 429: err } });
registry.registerPath({ method: 'get', path: '/v1/admin/service-areas', tags: ['admin · service areas (A13, AP-8)'], security: sec, responses: { 200: json(S.ServiceAreaList), 403: err } });
registry.registerPath({ method: 'get', path: '/v1/admin/service-areas/{id}', tags: ['admin · service areas (A13, AP-8)'], security: sec, request: { params: id }, responses: { 200: json(S.ServiceArea), 404: err } });
registry.registerPath({ method: 'post', path: '/v1/admin/service-areas', tags: ['admin · service areas (A13, AP-8)'], security: sec, request: { headers: idem, body: body(S.ServiceAreaCreateBody) }, responses: { 201: json(S.ServiceArea), 400: err, 409: err } });
registry.registerPath({ method: 'patch', path: '/v1/admin/service-areas/{id}', tags: ['admin · service areas (A13, AP-8)'], security: sec, request: { params: id, headers: idem, body: body(S.ServiceAreaUpdateBody) }, responses: { 200: json(S.ServiceArea), 202: json(S.ApprovalRequested), 400: err, 409: err } });
registry.registerPath({ method: 'post', path: '/v1/admin/service-areas/{id}/activation-requests', tags: ['admin · service areas (A13, AP-8)'], security: sec, request: { params: id, headers: idem, body: body(S.ServiceAreaActionBody) }, responses: { 202: json(S.ApprovalRequested), 400: err, 409: err } });
registry.registerPath({ method: 'post', path: '/v1/admin/service-areas/{id}/deactivate', tags: ['admin · service areas (A13, AP-8)'], security: sec, request: { params: id, headers: idem, body: body(S.ServiceAreaActionBody) }, responses: { 200: json(S.ServiceArea), 409: err } });
registry.registerPath({ method: 'get', path: '/v1/admin/app-releases', tags: ['admin · app releases'], security: sec, responses: { 200: json(z.object({ items: z.array(S.ReleasePolicy) })), 403: err } });
registry.registerPath({ method: 'post', path: '/v1/admin/app-releases/change-requests', tags: ['admin · app releases'], security: sec, request: { headers: idem, body: body(S.ReleasePolicyBody) }, responses: { 202: json(S.ApprovalRequested), 400: err, 409: err } });
registry.registerPath({ method: 'get', path: '/v1/admin/privacy-requests', tags: ['admin · privacy requests (AP-9)'], security: sec, responses: { 200: json(z.object({ items: z.array(S.PrivacyRequest) })), 403: err } });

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
