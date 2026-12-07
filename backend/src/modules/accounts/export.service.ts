import type { ClientApp } from '@mtaani/types';
import type { AuthContext } from '../../common/security/auth-context';
import type { AppDeps } from '../../config/deps';
import { withTx } from '../../database/db';
import { recordAudit } from '../audit-logs/audit.repository';

/**
 * Personal data export (B-14, KDPA right of access): everything Mtaani holds about the signed-in person, as JSON.
 * Generated on request and not stored. Each slice that adds personal data (orders, addresses, payouts, documents)
 * adds its section here; `sections` lists what is included so the file explains itself.
 */
export async function exportPersonalData(deps: AppDeps, auth: AuthContext, app: ClientApp, ip: string | null, requestId: string) {
  const db = deps.db;
  const [profile, roles, consents, waitlist, deletions, exports, activity] = await Promise.all([
    db.query(`select id, phone_e164 as "phone", full_name as "fullName", locale, data_saver as "dataSaver", sms_updates as "smsUpdates", status,
                     created_at as "createdAt", updated_at as "updatedAt" from public.profiles where id = $1`, [auth.userId]),
    db.query(`select role, granted_at as "grantedAt" from public.user_roles where user_id = $1 order by granted_at`, [auth.userId]),
    db.query(`select kind, version, granted, at from public.consents where user_id = $1 order by at`, [auth.userId]),
    db.query(`select lat::float8 as lat, lng::float8 as lng, created_at as "createdAt", notified_at as "notifiedAt" from public.service_area_waitlist where user_id = $1`, [auth.userId]),
    db.query(`select app, status, requested_at as "requestedAt", scheduled_for as "scheduledFor", cancelled_at as "cancelledAt"
                from public.account_deletion_requests where user_id = $1 order by requested_at`, [auth.userId]),
    db.query(`select app, format, created_at as "createdAt" from public.data_export_requests where user_id = $1 order by created_at`, [auth.userId]),
    db.query(`select at, action from public.audit_log where actor_id = $1 and actor_kind = 'user' order by id`, [auth.userId]),
  ]);
  const doc = {
    format: 'mtaani.personal-data-export',
    formatVersion: 1,
    generatedAt: new Date().toISOString(),
    requestedFrom: app,
    sections: ['account', 'roles', 'consents', 'locationWaitlist', 'deletionRequests', 'previousExports', 'yourActivity'],
    note: 'Orders, payments and other records will be added here as those features launch.',
    account: profile.rows[0] ?? null,
    roles: roles.rows,
    consents: consents.rows,
    locationWaitlist: waitlist.rows[0] ?? null,
    deletionRequests: deletions.rows,
    previousExports: exports.rows,
    yourActivity: activity.rows,
  };
  const body = JSON.stringify(doc, null, 2);
  await withTx(db, async (tx) => {
    await tx.query('insert into public.data_export_requests (user_id, app, bytes) values ($1, $2, $3)', [auth.userId, app, Buffer.byteLength(body)]);
    await recordAudit(tx, {
      actorId: auth.userId, actorKind: 'user', action: 'account.data_exported', actionGroup: 'account_changes',
      accountType: 'user', accountId: auth.userId, after: { app, bytes: Buffer.byteLength(body) }, ip, requestId,
    });
  });
  return body;
}
