import type { StaffRole } from '@mtaani/types';
import type { AuthContext } from '../../common/security/auth-context';
import { withTx, type Queryable } from '../../database/db';
import type { AppDeps } from '../../config/deps';
import { AppError } from '../../common/errors';
import { recordAudit } from '../audit-logs/audit.repository';
import { requestApproval } from './approvals.service';
import * as repo from './staff.repository';

/** N-17 (pilot assumption): granting these roles needs a second approver. */
export const ROLES_NEEDING_APPROVAL: readonly StaffRole[] = ['super_admin', 'finance_manager'];

export interface InvitePayload {
  fullName: string;
  email: string;
  role: StaffRole;
  region: string;
}

/** Sends the Supabase invite and records the invited staff member (no access until A23 + A24 are complete). */
export async function executeInvite(tx: Queryable, deps: AppDeps, p: InvitePayload, invitedBy: string, approvalRef: string | null, requestId?: string) {
  const { userId } = await deps.authAdmin.inviteUserByEmail(p.email, { redirectTo: `${deps.env.ADMIN_URL}/invite`, fullName: p.fullName });
  const staff = await repo.insertInvitedStaff(tx, { userId, ...p, invitedBy });
  await recordAudit(tx, {
    actorId: invitedBy, actorKind: 'staff', actorRole: 'super_admin', action: 'staff.invited', actionGroup: 'staff_and_roles',
    accountType: 'staff', accountId: userId, after: { role: p.role, region: p.region, email: p.email }, approvalRef, requestId: requestId ?? null,
  });
  return staff;
}

export async function inviteStaff(deps: AppDeps, actor: AuthContext, p: InvitePayload, requestId: string) {
  const existing = await repo.findStaffByEmail(deps.db, p.email);
  if (existing) throw new AppError('ALREADY_STAFF');
  if (ROLES_NEEDING_APPROVAL.includes(p.role)) {
    const approval = await requestApproval(deps.db, {
      action: 'staff.role_change', payload: { kind: 'invite', ...p }, reason: `Invite ${p.fullName} as ${p.role.replace('_', ' ')}`,
      requestedBy: actor.userId, requesterRole: actor.staffRole, dueInSeconds: 4 * 3600, requestId,
    });
    return { status: 'approval_required' as const, approval };
  }
  const staff = await withTx(deps.db, (tx) => executeInvite(tx, deps, p, actor.userId, null, requestId));
  return { status: 'invited' as const, staff };
}

export async function revokeInvite(deps: AppDeps, actor: AuthContext, userId: string, requestId: string) {
  await withTx(deps.db, async (tx) => {
    const s = await repo.findStaff(tx, userId, { forUpdate: true });
    if (!s || s.status !== 'invited') throw new AppError('NOT_FOUND', 'No pending invitation for this person.');
    await repo.setStaffStatus(tx, userId, 'deactivated');
    await deps.authAdmin.banUser(userId);
    await recordAudit(tx, { actorId: actor.userId, actorKind: 'staff', actorRole: actor.staffRole, action: 'staff.invite_revoked', actionGroup: 'staff_and_roles', accountType: 'staff', accountId: userId, requestId });
  });
}

/**
 * A24 → access. Called after the person set a password (A23) and verified an authenticator (AAL2 token).
 * Their next token refresh carries the staff role.
 */
export async function activateSelf(deps: AppDeps, auth: AuthContext, requestId: string) {
  if (auth.aal !== 'aal2') throw new AppError('MFA_REQUIRED', 'Set up your authenticator first.');
  await withTx(deps.db, async (tx) => {
    const s = await repo.findStaff(tx, auth.userId, { forUpdate: true });
    if (!s || s.status !== 'invited') throw new AppError('NOT_INVITED');
    await repo.setStaffStatus(tx, auth.userId, 'active', { activated: true, mfaEnrolled: true });
    await recordAudit(tx, { actorId: auth.userId, actorKind: 'staff', actorRole: s.role, action: 'staff.activated', actionGroup: 'staff_and_roles', accountType: 'staff', accountId: auth.userId, requestId });
  });
  return { refreshSession: true };
}

/** A23: what the invited person was invited as (they can't read staff tables themselves). */
export async function myInvitation(deps: AppDeps, auth: AuthContext) {
  const s = await repo.findStaff(deps.db, auth.userId);
  if (!s || s.status !== 'invited') throw new AppError('NOT_INVITED');
  const by = s ? await deps.db.query<{ full_name: string | null }>(
    'select m.full_name from public.staff_members m join public.staff_members me on me.invited_by = m.user_id where me.user_id = $1', [auth.userId]) : null;
  return { fullName: s.fullName, email: s.email, role: s.role, region: s.region, invitedBy: by?.rows[0]?.full_name ?? null };
}

/** N-19 (pilot assumption): an authenticator reset needs a second Super admin. */
export async function requestMfaReset(deps: AppDeps, actor: AuthContext, userId: string, reason: string, requestId: string) {
  const s = await repo.findStaff(deps.db, userId);
  if (!s || s.status === 'deactivated') throw new AppError('NOT_FOUND');
  return requestApproval(deps.db, {
    action: 'staff.mfa_reset', payload: { userId, fullName: s.fullName, email: s.email }, reason,
    requestedBy: actor.userId, requesterRole: actor.staffRole, dueInSeconds: 4 * 3600, requestId,
  });
}

/** Executed when a second Super admin approves: removes factors, signs the person out everywhere. */
export async function executeMfaReset(tx: Queryable, deps: AppDeps, userId: string, approvedBy: string, approvalRef: string) {
  const removed = await deps.authAdmin.deleteMfaFactors(userId);
  await repo.setStaffStatus(tx, userId, (await repo.findStaff(tx, userId))?.status ?? 'active', { mfaEnrolled: false });
  const sessions = await repo.deleteSessions(tx, userId, {});
  await recordAudit(tx, { actorId: approvedBy, actorKind: 'staff', actorRole: 'super_admin', action: 'staff.mfa_reset', actionGroup: 'staff_and_roles', accountType: 'staff', accountId: userId, after: { factorsRemoved: removed, sessionsEnded: sessions }, approvalRef });
}

/** A26 My security. */
export async function security(deps: AppDeps, auth: AuthContext) {
  const s = await repo.findStaff(deps.db, auth.userId);
  if (!s) throw new AppError('FORBIDDEN');
  const current = typeof auth.claims.session_id === 'string' ? auth.claims.session_id : null;
  const sessions = (await repo.listSessions(deps.db, auth.userId)).map((x) => ({ ...x, current: x.id === current }));
  return {
    sessions,
    signIns: await repo.recentSignIns(deps.db, auth.userId),
    authenticator: { enrolled: Boolean(s.mfaEnrolledAt), since: s.mfaEnrolledAt },
    access: { role: s.role, region: s.region, invitedAt: s.invitedAt },
  };
}

export async function endSession(deps: AppDeps, auth: AuthContext, sessionId: string | 'others', requestId: string) {
  const current = typeof auth.claims.session_id === 'string' ? auth.claims.session_id : null;
  if (sessionId !== 'others' && sessionId === current) throw new AppError('CONFLICT', 'Use “Sign out” to end the session you are using.');
  const ended = await repo.deleteSessions(deps.db, auth.userId, sessionId === 'others' ? { except: current } : { only: sessionId });
  await recordAudit(deps.db, { actorId: auth.userId, actorKind: 'staff', actorRole: auth.staffRole, action: 'staff.sessions_ended', actionGroup: 'sign_ins', accountType: 'staff', accountId: auth.userId, after: { ended }, requestId });
  return { ended };
}

export { listStaff } from './staff.repository';
