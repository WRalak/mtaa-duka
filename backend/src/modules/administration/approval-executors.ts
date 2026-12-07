import type { ApprovalAction } from '@mtaani/types';
import type { Queryable } from '../../database/db';
import type { AppDeps } from '../../config/deps';
import type { ApprovalRow } from './approvals.repository';
import { executeInvite, executeMfaReset, type InvitePayload } from './staff.service';
import { executeActivation, executeChange } from '../service-areas/service-areas.service';
import { executePolicyChange } from '../releases/releases.service';

export type Executor = (tx: Queryable, approval: ApprovalRow, ctx: { deps: AppDeps; decidedBy: string; requestId?: string }) => Promise<void>;

/**
 * What happens when a request is APPROVED, run inside the approval transaction (if the action fails, the
 * approval is rolled back). Each slice registers the actions it owns. Actions without an executor can't be
 * requested yet.
 */
export const executors: Partial<Record<ApprovalAction, Executor>> = {
  'staff.role_change': async (tx, a, { deps, requestId }) => {
    const p = a.payload as unknown as InvitePayload & { kind: string };
    if (p.kind !== 'invite') throw new Error(`unsupported staff.role_change kind ${p.kind}`);
    await executeInvite(tx, deps, { fullName: p.fullName, email: p.email, role: p.role, region: p.region }, a.requestedBy, a.ref, requestId);
  },
  'staff.mfa_reset': async (tx, a, { deps, decidedBy }) => {
    await executeMfaReset(tx, deps, String(a.payload.userId), decidedBy, a.ref);
  },
  'service_area.activate': async (tx, a, { decidedBy }) => executeActivation(tx, a.payload, decidedBy, a.ref),
  'service_area.change': async (tx, a, { decidedBy }) => executeChange(tx, a.payload, decidedBy, a.ref),
  'app_release.change': async (tx, a, { decidedBy }) => executePolicyChange(tx, a.payload, decidedBy, a.ref),
};
