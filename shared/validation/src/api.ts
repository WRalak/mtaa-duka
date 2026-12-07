import { CLIENT_APPS } from '@mtaani/types';
import { KenyanPhone } from './primitives';
import { z } from 'zod';
import { ApprovalAction, ApprovalStatus, AppRole, StaffRole } from './enums';

export const HealthResponse = z.object({
  status: z.enum(['ok', 'degraded']),
  checks: z.record(z.string(), z.enum(['ok', 'fail'])),
  /** What is running: package version, git commit and deployment environment. */
  version: z.string().optional(),
  sha: z.string().optional(),
  env: z.string().optional(),
});

export const MeResponse = z.object({
  id: z.string(),
  roles: z.array(AppRole),
  staffRole: StaffRole.nullable(),
  aal: z.enum(['aal1', 'aal2']).nullable(),
  profile: z
    .object({
      fullName: z.string().nullable(),
      locale: z.enum(['en', 'sw']),
      phoneMasked: z.string().nullable(),
      dataSaver: z.boolean().optional(),
      smsUpdates: z.boolean().optional(),
    })
    .nullable(),
});

export const ApprovalView = z.enum([
  'waiting_for_me',
  'pending',
  'escalated',
  'approved',
  'rejected',
  'requested_by_me',
]);

/** Opaque keyset cursor: pass back a list response's `nextCursor` to get the next page. */
export const PageCursor = z.string().max(512).optional();

export const ApprovalListQuery = z.object({
  view: ApprovalView.default('waiting_for_me'),
  action: ApprovalAction.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: PageCursor,
});

export const Approval = z.object({
  ref: z.string(),
  action: ApprovalAction,
  status: ApprovalStatus,
  reason: z.string(),
  requiredRoles: z.array(StaffRole),
  requestedBy: z.string(),
  requestedAt: z.string(),
  dueAt: z.string(),
  decidedBy: z.string().nullable(),
  decisionNote: z.string().nullable(),
  decidedAt: z.string().nullable(),
  payload: z.record(z.string(), z.unknown()),
});
export type Approval = z.infer<typeof Approval>;

export const ApprovalDecisionBody = z.object({
  note: z.string().trim().min(3, 'A decision note is required.').max(2000),
});

export const AuditQuery = z.object({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  actor: z.string().optional(),
  action: z.string().optional(),
  actionGroup: z.string().optional(),
  accountType: z.string().optional(),
  accountId: z.string().optional(),
  transaction: z.string().optional(),
  cursor: z.coerce.number().int().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const AuditEntry = z.object({
  id: z.number().int(),
  at: z.string(),
  actorId: z.string().nullable(),
  actorKind: z.enum(['staff', 'system', 'user']),
  actorRole: z.string().nullable(),
  action: z.string(),
  actionGroup: z.string(),
  accountType: z.string().nullable(),
  accountId: z.string().nullable(),
  transactionRef: z.string().nullable(),
  before: z.unknown().nullable(),
  after: z.unknown().nullable(),
  approvalRef: z.string().nullable(),
  requestId: z.string().nullable(),
});

// ---------------------------------------------------------------- Slice A: accounts

export const ConsentKind = z.enum(['terms', 'privacy', 'location', 'identity_documents', 'device_signals']);

export const RegisterBody = z.object({
  app: z.enum(CLIENT_APPS),
  /** Versions of the Terms and Privacy Policy the person accepted on C03 / R23. */
  termsVersion: z.string().min(1).max(40),
  privacyVersion: z.string().min(1).max(40),
});

export const UpdateProfileBody = z
  .object({
    fullName: z.string().trim().min(1).max(120).optional(),
    locale: z.enum(['en', 'sw']).optional(),
    dataSaver: z.boolean().optional(),
    smsUpdates: z.boolean().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, { message: 'Nothing to update.' });

export const ConsentBody = z.object({ kind: ConsentKind, version: z.string().min(1).max(40), granted: z.boolean() });

export const PhoneChangeCheckBody = z.object({ newPhone: KenyanPhone });

// ---------------------------------------------------------------- Slice A: staff
export const StaffInviteBody = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().transform((e) => e.toLowerCase()).refine((e) => e.endsWith('@mtaani.co.ke'), { message: 'Must be an @mtaani.co.ke address.' }),
  role: StaffRole,
  region: z.string().trim().min(2).max(60),
});

export const StaffMember = z.object({
  userId: z.string(),
  fullName: z.string().nullable(),
  email: z.string().nullable(),
  role: StaffRole,
  region: z.string().nullable(),
  status: z.enum(['invited', 'active', 'suspended', 'deactivated']),
  mfaEnrolledAt: z.string().nullable(),
  invitedAt: z.string().nullable(),
  activatedAt: z.string().nullable(),
});

export const StaffInviteResult = z.discriminatedUnion('status', [
  z.object({ status: z.literal('invited'), staff: StaffMember }),
  z.object({ status: z.literal('approval_required'), approval: Approval }),
]);

export const MfaResetBody = z.object({ reason: z.string().trim().min(5).max(500) });

export const SecurityView = z.object({
  sessions: z.array(z.object({ id: z.string(), current: z.boolean(), userAgent: z.string().nullable(), ip: z.string().nullable(), createdAt: z.string(), lastActiveAt: z.string().nullable() })),
  signIns: z.array(z.object({ at: z.string(), action: z.string(), ip: z.string().nullable() })),
  authenticator: z.object({ enrolled: z.boolean(), since: z.string().nullable() }),
  access: z.object({ role: StaffRole, region: z.string().nullable(), invitedAt: z.string().nullable() }),
});

// ---------------------------------------------------------------- P1: service areas (B-1, A-8)

// [lng, lat]; an altitude, if a drawing tool adds one, is dropped.
const Position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).rest(z.number())
  .transform((p): [number, number] => [p[0], p[1]]);
const PolygonCoords = z.array(z.array(Position).min(4)).min(1);
/** GeoJSON Polygon or MultiPolygon, WGS84 [lng, lat]. Geometry rules (closed, not self-intersecting) are checked by the API. */
export const Boundary = z.discriminatedUnion('type', [
  z.object({ type: z.literal('Polygon'), coordinates: PolygonCoords }),
  z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(PolygonCoords).min(1) }),
]);
const Ksh = z.number().int().min(0).max(100_000);
const ClockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour time, e.g. 06:30.');

/** Every setting is optional and nullable: nothing is invented; activation needs boundary, delivery fee and hours. */
export const ServiceAreaSettings = z.object({
  name: z.string().trim().min(2).max(80),
  boundary: Boundary.nullable(),
  boundaryNote: z.string().trim().max(500).nullable(),
  deliveryFeeKsh: Ksh.nullable(),
  extraShopFeeKsh: Ksh.nullable(),
  distanceChargePerKmKsh: Ksh.nullable(),
  distanceChargeFromKm: z.number().min(0).max(50).nullable(),
  maxShopsPerOrder: z.number().int().min(1).max(20).nullable(),
  shopRequestRadiusM: z.number().int().min(100).max(20_000).nullable(),
  orderingOpens: ClockTime.nullable(),
  orderingCloses: ClockTime.nullable(),
  acceptingOrders: z.boolean(),
});
export const ServiceAreaCreateBody = ServiceAreaSettings.partial().extend({ cityId: z.uuid(), name: ServiceAreaSettings.shape.name });
export const ServiceAreaUpdateBody = ServiceAreaSettings.partial()
  .extend({ reason: z.string().trim().min(3).max(500).optional() })
  .refine((b) => Object.keys(b).some((k) => k !== 'reason'), { message: 'Nothing to update.' });
export const ServiceAreaActionBody = z.object({ reason: z.string().trim().min(3).max(500) });

export const City = z.object({ id: z.string(), name: z.string(), countryCode: z.string(), status: z.enum(['planned', 'pilot', 'live', 'paused']) });
export const ServiceArea = ServiceAreaSettings.extend({
  id: z.string(),
  cityId: z.string(),
  cityName: z.string(),
  status: z.enum(['draft', 'active', 'inactive']),
  areaKm2: z.number().nullable(),
  label: z.enum(['pilot', 'final']),
  version: z.number(),
  activatedAt: z.string().nullable(),
  activationApprovalRef: z.string().nullable(),
  pendingApprovalRef: z.string().nullable(),
  updatedAt: z.string(),
});
export const ServiceAreaList = z.object({ cities: z.array(City), items: z.array(ServiceArea) });
export const ApprovalRequested = z.object({ approvalRef: z.string(), status: z.literal('pending') });

export const CoverageQuery = z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180) });
/** C06 decides from this: served → continue; not served → "Area not served". Nothing about other areas is revealed. */
export const CoverageResponse = z.object({
  served: z.boolean(),
  area: z.object({
    id: z.string(),
    name: z.string(),
    acceptingOrders: z.boolean(),
    openNow: z.boolean().nullable(),
    orderingOpens: z.string().nullable(),
    orderingCloses: z.string().nullable(),
    deliveryFeeKsh: z.number().nullable(),
    extraShopFeeKsh: z.number().nullable(),
  }).nullable(),
  city: z.object({ name: z.string() }).nullable(),
  /** Names of live areas taking orders, for C06's "Mtaani is starting in …". Empty when none is live. */
  liveAreaNames: z.array(z.string()),
  onWaitlist: z.boolean(),
});
export const WaitlistBody = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), join: z.boolean() });

// ---------------------------------------------------------------- P1: account deletion and export (B-14)

export const DeletionRequestBody = z.object({
  app: z.enum(CLIENT_APPS),
  /** Typed confirmation shown on CP-13. */
  confirm: z.literal('DELETE'),
  reason: z.string().trim().max(500).optional(),
});
export const DeletionStatus = z.object({
  status: z.enum(['none', 'scheduled', 'processing', 'completed', 'failed', 'cancelled']),
  requestedAt: z.string().nullable(),
  scheduledFor: z.string().nullable(),
  graceDays: z.number(),
  /** What Mtaani keeps after deletion and why (shown on CP-13). */
  retained: z.array(z.object({ category: z.string(), why: z.string(), period: z.string() })),
});

// ---------------------------------------------------------------- P1: app releases (H-8)

export const ReleaseQuery = z.object({
  app: z.enum(CLIENT_APPS),
  platform: z.enum(['android', 'ios']),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
});
export const ReleaseStatus = z.object({
  app: z.enum(CLIENT_APPS),
  platform: z.enum(['android', 'ios']),
  installedVersion: z.string(),
  minimumSupportedVersion: z.string().nullable(),
  latestVersion: z.string().nullable(),
  /** Below the minimum: the app must block normal use and show CP-17 / SP-10 / RP-12. */
  updateRequired: z.boolean(),
  /** Below the latest but supported: the app may offer an optional update. */
  updateAvailable: z.boolean(),
  storeUrl: z.string().nullable(),
  message: z.string().nullable(),
});
const SemVer = z.string().regex(/^\d+\.\d+\.\d+$/, 'Use a version like 1.4.0.');
export const ReleasePolicyBody = z.object({
  app: z.enum(CLIENT_APPS),
  platform: z.enum(['android', 'ios']),
  minSupportedVersion: SemVer.nullable(),
  latestVersion: SemVer.nullable(),
  storeUrl: z.url({ protocol: /^https$/ }).nullable(),
  message: z.string().trim().max(300).nullable(),
  reason: z.string().trim().min(3).max(500),
});
export const ReleasePolicy = ReleasePolicyBody.omit({ reason: true }).extend({
  updatedAt: z.string().nullable(),
  approvalRef: z.string().nullable(),
  pendingApprovalRef: z.string().nullable(),
});

// ---------------------------------------------------------------- P1: legal documents (B-18)

export const LegalDocumentId = z.enum(['terms', 'privacy']);
export const LegalDocument = z.object({
  id: LegalDocumentId,
  title: z.string(),
  version: z.string(),
  /** `draft` until Kenyan counsel approves; apps show the draft banner (CP-14). */
  status: z.enum(['draft', 'approved']),
  legalEntityName: z.string().nullable(),
  updatedOn: z.string(),
  markdown: z.string(),
});

export const PrivacyRequest = z.object({
  kind: z.enum(['deletion', 'export']),
  id: z.string(),
  userId: z.string(),
  app: z.enum(CLIENT_APPS),
  status: z.string(),
  requestedAt: z.string(),
  scheduledFor: z.string().nullable(),
  completedAt: z.string().nullable(),
});
