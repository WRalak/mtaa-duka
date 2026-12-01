import { z } from 'zod';
import { ApprovalAction, ApprovalStatus, AppRole, StaffRole } from './enums';

export const HealthResponse = z.object({
  status: z.enum(['ok', 'degraded']),
  checks: z.record(z.string(), z.enum(['ok', 'fail'])),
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

export const ApprovalListQuery = z.object({
  view: ApprovalView.default('waiting_for_me'),
  action: ApprovalAction.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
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
