import type { ClientApp } from '@mtaani/types';
import { maskPhone, normaliseKenyanPhone } from '@mtaani/shared-utils';
import type { AuthContext } from '../../common/security/auth-context';
import { withTx } from '../../database/db';
import type { AppDeps } from '../../config/deps';
import { AppError } from '../../common/errors';
import { recordAudit } from '../audit-logs/audit.repository';
import * as repo from './users.repository';

/** Supabase puts the verified phone in the token as digits without "+" (e.g. 254712345678). */
export function tokenPhone(auth: AuthContext): string | null {
  const raw = auth.claims.phone;
  return typeof raw === 'string' && raw ? normaliseKenyanPhone(raw) : null;
}

export async function me(deps: AppDeps, auth: AuthContext) {
  const profile = await repo.findOwnProfile(deps.db, auth.claims, auth.userId);
  return {
    id: auth.userId,
    roles: auth.appRoles,
    staffRole: auth.staffRole,
    aal: auth.aal,
    profile: profile
      ? { fullName: profile.full_name, locale: profile.locale, phoneMasked: maskPhone(profile.phone_e164), dataSaver: profile.data_saver, smsUpdates: profile.sms_updates }
      : null,
  };
}

/**
 * First sign-in in an app (C03–C04, R23–R24, S01). Creates the profile from the verified phone, records the
 * Terms/Privacy consent, and grants the customer role in the customer app. Shop and rider roles are granted
 * only when their application is approved (slice B). Safe to call again.
 */
export async function register(deps: AppDeps, auth: AuthContext, body: { app: ClientApp; termsVersion: string; privacyVersion: string }, ip: string | null, requestId: string) {
  const phone = tokenPhone(auth);
  if (!phone) throw new AppError('FORBIDDEN', 'Sign in with your phone number first.');
  await withTx(deps.db, async (tx) => {
    const owner = await repo.profilePhoneOwner(tx, phone);
    if (owner && owner !== auth.userId) throw new AppError('PHONE_IN_USE');
    await repo.upsertProfile(tx, auth.userId, phone);
    if (body.app === 'customer') await repo.grantRole(tx, auth.userId, 'customer');
    await repo.recordConsent(tx, auth.userId, 'terms', body.termsVersion, true, ip);
    await repo.recordConsent(tx, auth.userId, 'privacy', body.privacyVersion, true, ip);
    await recordAudit(tx, { actorId: auth.userId, actorKind: 'user', action: 'account.registered', actionGroup: 'sign_ins', accountType: 'user', accountId: auth.userId, after: { app: body.app }, ip, requestId });
  });
  // Roles are read into the token by the access-token hook: the client refreshes its session next.
  return { ...(await me(deps, auth)), refreshSession: body.app === 'customer' && !auth.appRoles.includes('customer') };
}

export async function updateProfile(deps: AppDeps, auth: AuthContext, body: { fullName?: string; locale?: 'en' | 'sw'; dataSaver?: boolean; smsUpdates?: boolean }) {
  await repo.updateOwnProfile(deps.db, auth.claims, auth.userId, {
    ...(body.fullName !== undefined ? { full_name: body.fullName } : {}),
    ...(body.locale !== undefined ? { locale: body.locale } : {}),
    ...(body.dataSaver !== undefined ? { data_saver: body.dataSaver } : {}),
    ...(body.smsUpdates !== undefined ? { sms_updates: body.smsUpdates } : {}),
  });
  return me(deps, auth);
}

export async function addConsent(deps: AppDeps, auth: AuthContext, body: { kind: string; version: string; granted: boolean }, ip: string | null) {
  await repo.recordConsent(deps.db, auth.userId, body.kind, body.version, body.granted, ip);
}

/**
 * C42: checks before Supabase sends a code to the new number. N-16 (pilot assumption): not allowed while an
 * order is in progress — orders exist from slice C, so there is nothing to check before then.
 */
export async function checkPhoneChange(deps: AppDeps, auth: AuthContext, newPhone: string) {
  const current = await repo.profilePhone(deps.db, auth.userId);
  if (current === newPhone) throw new AppError('PHONE_UNCHANGED');
  const owner = await repo.profilePhoneOwner(deps.db, newPhone);
  if (owner && owner !== auth.userId) throw new AppError('PHONE_IN_USE');
  return { ok: true, newPhoneMasked: maskPhone(newPhone) };
}

/**
 * C43: after Supabase verified the code sent to the new number (and the app refreshed its session), copy the new
 * number to the profile and tell the old number by SMS (N-16 pilot assumption). M-Pesa numbers are not changed.
 */
export async function completePhoneChange(deps: AppDeps, auth: AuthContext, requestId: string) {
  const newPhone = tokenPhone(auth);
  if (!newPhone) throw new AppError('FORBIDDEN', 'Confirm the code sent to your new number first.');
  const oldPhone = await withTx(deps.db, async (tx) => {
    const old = await repo.profilePhone(tx, auth.userId);
    if (old === newPhone) throw new AppError('PHONE_UNCHANGED');
    const owner = await repo.profilePhoneOwner(tx, newPhone);
    if (owner && owner !== auth.userId) throw new AppError('PHONE_IN_USE');
    await repo.setProfilePhone(tx, auth.userId, newPhone);
    await recordAudit(tx, {
      actorId: auth.userId, actorKind: 'user', action: 'account.phone_changed', actionGroup: 'sign_ins', accountType: 'user', accountId: auth.userId,
      before: { phone: maskPhone(old) }, after: { phone: maskPhone(newPhone) }, requestId,
    });
    return old;
  });
  let oldNumberNotified = false;
  if (oldPhone) {
    try {
      await deps.sms.send(oldPhone, `Your Mtaani number was changed to ${maskPhone(newPhone)}. If this wasn't you, call Mtaani support now.`);
      oldNumberNotified = true;
    } catch (err) {
      deps.logger.warn({ requestId, err: (err as Error).message }, 'old-number notice not sent');
      await recordAudit(deps.db, { actorId: null, actorKind: 'system', action: 'account.phone_change_notice_failed', actionGroup: 'sign_ins', accountType: 'user', accountId: auth.userId, requestId });
    }
  }
  return { phoneMasked: maskPhone(newPhone), oldNumberNotified };
}
