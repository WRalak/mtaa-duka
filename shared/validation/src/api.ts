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
