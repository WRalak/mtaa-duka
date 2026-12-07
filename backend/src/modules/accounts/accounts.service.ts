import { ACCOUNT_DELETION_GRACE_DAYS } from '@mtaani/constants';
import type { ClientApp } from '@mtaani/types';
import { formatDateEat } from '@mtaani/utils';
import type { AuthContext } from '../../common/security/auth-context';
import { AppError } from '../../common/errors';
import type { AppDeps } from '../../config/deps';
import { withTx } from '../../database/db';
import { recordAudit } from '../audit-logs/audit.repository';
import * as repo from './deletion.repository';
import { RETAINED_AFTER_DELETION } from './retention';

/**
 * Account deletion (B-14, owner decision 2026-12-07): asked for in the app, confirmed, then a 30-day grace period
 * during which it can be cancelled. When it falls due the API's scheduler erases personal data, closes sign-in and
 * keeps only the records the law requires (restricted access, RETAINED_AFTER_DELETION). Staff accounts are closed
 * by a Super admin, not here.
 */
export const MAX_ATTEMPTS = 5;

function view(r: repo.DeletionRow | null) {
  const active = r && r.status !== 'cancelled' ? r : null;
  return {
    status: (active?.status ?? 'none') as 'none' | 'scheduled' | 'processing' | 'completed' | 'failed',
    requestedAt: active ? active.requestedAt.toISOString() : null,
    scheduledFor: active ? active.scheduledFor.toISOString() : null,
    graceDays: ACCOUNT_DELETION_GRACE_DAYS,
    retained: RETAINED_AFTER_DELETION.map(({ label, why, period }) => ({ category: label, why, period })),
  };
}

export async function deletionStatus(deps: AppDeps, auth: AuthContext) {
  return view(await repo.latestForUser(deps.db, auth.userId));
}

/**
 * Hook for later slices: an account can't be deleted while an order is in progress or money is owed to or by it
 * (orders, payouts and holds arrive with slices C–G). Nothing blocks deletion today.
 */
async function deletionBlockers(): Promise<string[]> {
  return [];
}

export async function requestDeletion(deps: AppDeps, auth: AuthContext, body: { app: ClientApp; reason?: string }, ip: string | null, requestId: string) {
  if (auth.appRoles.includes('staff') || auth.staffRole) throw new AppError('STAFF_ACCOUNT');
  const blockers = await deletionBlockers();
  if (blockers.length) throw new AppError('ACTIVE_ORDERS', 'Finish or cancel your current orders before deleting your account.', { blockers });
  const row = await withTx(deps.db, async (tx) => {
    if (await repo.openForUser(tx, auth.userId, { forUpdate: true })) throw new AppError('DELETION_SCHEDULED');
    const r = await repo.insertRequest(tx, auth.userId, body.app, body.reason?.trim() || null, ACCOUNT_DELETION_GRACE_DAYS).catch((e: { code?: string }) => {
      if (e.code === '23505') throw new AppError('DELETION_SCHEDULED');
      throw e;
    });
    await recordAudit(tx, {
      actorId: auth.userId, actorKind: 'user', action: 'account.deletion_requested', actionGroup: 'account_changes',
      accountType: 'user', accountId: auth.userId, after: { app: body.app, scheduledFor: r.scheduledFor.toISOString() }, ip, requestId,
    });
    return r;
  });
  await notify(deps, auth.userId, `Your Mtaani account will be deleted on ${formatDateEat(row.scheduledFor)}. Changed your mind? Open the app and cancel before then.`);
  return view(row);
}

export async function cancelDeletion(deps: AppDeps, auth: AuthContext, ip: string | null, requestId: string) {
  const row = await withTx(deps.db, async (tx) => {
    const open = await repo.openForUser(tx, auth.userId, { forUpdate: true });
    if (!open || open.status !== 'scheduled') {
      if (open?.status === 'processing') throw new AppError('CONFLICT', 'Your account is being deleted now and can no longer be kept.');
      throw new AppError('NO_DELETION_SCHEDULED');
    }
    await repo.cancel(tx, open.id);
    await recordAudit(tx, {
      actorId: auth.userId, actorKind: 'user', action: 'account.deletion_cancelled', actionGroup: 'account_changes',
      accountType: 'user', accountId: auth.userId, before: { status: 'scheduled' }, after: { status: 'cancelled' }, ip, requestId,
    });
    return { ...open, status: 'cancelled' as const };
  });
  await notify(deps, auth.userId, 'Your Mtaani account will not be deleted. You cancelled the request.');
  return view(row);
}

/** Best effort: a failed SMS never blocks the request itself. */
async function notify(deps: AppDeps, userId: string, message: string) {
  const phone = await repo.phoneOf(deps.db, userId);
  if (!phone) return;
  await deps.sms.send(phone, message).catch((err: Error) => deps.logger.warn({ err: err.message }, 'deletion SMS not sent'));
}

/**
 * Processes due requests. Order: (1) erase personal data in the database, (2) close sign-in in Supabase Auth,
 * (3) record completion. Each step is idempotent, so a failed request is retried safely on the next run.
 */
export async function processDueDeletions(deps: AppDeps, now = new Date(), batch = 20): Promise<{ completed: number; failed: number }> {
  const due = await withTx(deps.db, (tx) => repo.claimDue(tx, now, batch, MAX_ATTEMPTS));
  let completed = 0, failed = 0;
  for (const d of due) {
    try {
      await withTx(deps.db, async (tx) => {
        await repo.erasePersonalData(tx, d.userId);
        await recordAudit(tx, {
          actorId: null, actorKind: 'system', action: 'account.personal_data_erased', actionGroup: 'account_changes',
          accountType: 'user', accountId: d.userId, after: { request: d.id, attempt: d.attempts },
        });
      });
      await deps.authAdmin.deleteUser(d.userId);
      const retained = RETAINED_AFTER_DELETION.map((r) => r.category);
      await withTx(deps.db, async (tx) => {
        await repo.complete(tx, d.id, retained);
        await recordAudit(tx, {
          actorId: null, actorKind: 'system', action: 'account.deleted', actionGroup: 'account_changes',
          accountType: 'user', accountId: d.userId, after: { request: d.id, retained },
        });
      });
      completed++;
    } catch (err) {
      failed++;
      deps.logger.error({ request: d.id, attempt: d.attempts, err: (err as Error).message }, 'account deletion failed; will retry');
      await repo.fail(deps.db, d.id, (err as Error).message);
    }
  }
  return { completed, failed };
}
