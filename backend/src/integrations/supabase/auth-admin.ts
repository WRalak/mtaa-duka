import { createClient } from '@supabase/supabase-js';
import { AppError } from '../../common/errors';
import { createPolicyFetch } from '../http';

/** Server-only operations on Supabase Auth used by the API. Never exposed to clients. */
export interface AuthAdmin {
  /** Sends Supabase's invite email; the link lands on the admin app's /invite page (A23). */
  inviteUserByEmail(email: string, opts: { redirectTo: string; fullName: string }): Promise<{ userId: string }>;
  /** Blocks sign-in (revoked invite, deactivated staff). */
  banUser(userId: string): Promise<void>;
  /** Removes every MFA factor so the person must enrol a new authenticator (A24). */
  deleteMfaFactors(userId: string): Promise<number>;
  /**
   * Closes a deleted account's sign-in (B-14): bans it, then soft-deletes it in Supabase Auth so the id stays valid
   * for records the law requires us to keep. Already deleted = success (the step is retried safely).
   */
  deleteUser(userId: string): Promise<void>;
}

export function createAuthAdmin(url: string, serviceRoleKey: string): AuthAdmin {
  const sb = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    // Timeouts and safe retries: PUT/DELETE (ban, remove factor) may repeat; the invite POST never does.
    global: { fetch: createPolicyFetch({ name: 'supabase-auth-admin' }) },
  });
  return {
    async inviteUserByEmail(email, { redirectTo, fullName }) {
      const { data, error } = await sb.auth.admin.inviteUserByEmail(email, { redirectTo, data: { full_name: fullName } });
      if (error || !data.user) throw new AppError('SERVICE_UNAVAILABLE', 'The invitation email could not be sent.', { reason: error?.message });
      return { userId: data.user.id };
    },
    async banUser(userId) {
      const { error } = await sb.auth.admin.updateUserById(userId, { ban_duration: '876000h' });
      if (error) throw new AppError('SERVICE_UNAVAILABLE', 'Could not block this account.', { reason: error.message });
    },
    async deleteMfaFactors(userId) {
      const { data, error } = await sb.auth.admin.mfa.listFactors({ userId });
      if (error) throw new AppError('SERVICE_UNAVAILABLE', 'Could not read authenticators.', { reason: error.message });
      for (const f of data.factors) {
        const del = await sb.auth.admin.mfa.deleteFactor({ id: f.id, userId });
        if (del.error) throw new AppError('SERVICE_UNAVAILABLE', 'Could not remove an authenticator.', { reason: del.error.message });
      }
      return data.factors.length;
    },
    async deleteUser(userId) {
      const ban = await sb.auth.admin.updateUserById(userId, { ban_duration: '876000h' });
      if (ban.error && ban.error.status !== 404) throw new AppError('SERVICE_UNAVAILABLE', 'Could not block this account.', { reason: ban.error.message });
      const { error } = await sb.auth.admin.deleteUser(userId, true);
      if (error && error.status !== 404) throw new AppError('SERVICE_UNAVAILABLE', 'Could not delete the sign-in account.', { reason: error.message });
    },
  };
}

/** Used when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set: fails loudly. */
export const unconfiguredAuthAdmin: AuthAdmin = {
  async inviteUserByEmail() { throw new AppError('SERVICE_UNAVAILABLE', 'Supabase admin access is not configured on this environment.'); },
  async banUser() { throw new AppError('SERVICE_UNAVAILABLE', 'Supabase admin access is not configured on this environment.'); },
  async deleteMfaFactors() { throw new AppError('SERVICE_UNAVAILABLE', 'Supabase admin access is not configured on this environment.'); },
  async deleteUser() { throw new AppError('SERVICE_UNAVAILABLE', 'Supabase admin access is not configured on this environment.'); },
};
