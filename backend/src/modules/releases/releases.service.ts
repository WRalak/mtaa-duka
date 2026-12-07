import type { ClientApp, MobilePlatform } from '@mtaani/types';
import { compareVersions } from '@mtaani/utils';
import type { AuthContext } from '../../common/security/auth-context';
import { AppError } from '../../common/errors';
import type { AppDeps } from '../../config/deps';
import type { Db, Queryable } from '../../database/db';
import { requestApproval } from '../administration/approvals.service';
import { recordAudit } from '../audit-logs/audit.repository';

/**
 * App release policy (H-8): per app and platform, the minimum supported version (below it the app blocks normal
 * use and shows CP-17 / SP-10 / RP-12, and the API answers 426), the latest version (an optional update), the store
 * link and a message. Each app is configured independently. Changes are maker-checker (app_release.change).
 */
export interface ReleasePolicyRow {
  app: ClientApp;
  platform: MobilePlatform;
  minSupportedVersion: string | null;
  latestVersion: string | null;
  storeUrl: string | null;
  message: string | null;
  updatedAt: Date | null;
  approvalRef: string | null;
}

const COLS = `app, platform, min_supported_version as "minSupportedVersion", latest_version as "latestVersion", store_url as "storeUrl",
  message, updated_at as "updatedAt", approval_ref as "approvalRef"`;

export async function listPolicies(q: Queryable): Promise<ReleasePolicyRow[]> {
  return (await q.query<ReleasePolicyRow>(`select ${COLS} from public.app_release_policies order by app, platform`)).rows;
}

/** Policies keyed "app/platform", cached briefly: the version gate reads this on every mobile request. */
export function policyReader(db: Queryable, ttlMs = 60_000) {
  let cached: { at: number; value: Map<string, ReleasePolicyRow> } | null = null;
  return async (): Promise<Map<string, ReleasePolicyRow>> => {
    if (cached && Date.now() - cached.at < ttlMs) return cached.value;
    const rows = await listPolicies(db);
    cached = { at: Date.now(), value: new Map(rows.map((r) => [`${r.app}/${r.platform}`, r])) };
    return cached.value;
  };
}

export function releaseStatus(p: ReleasePolicyRow | undefined, app: ClientApp, platform: MobilePlatform, installed: string) {
  const min = p?.minSupportedVersion ?? null;
  const latest = p?.latestVersion ?? null;
  const updateRequired = !!min && compareVersions(installed, min) < 0;
  return {
    app, platform, installedVersion: installed, minimumSupportedVersion: min, latestVersion: latest,
    updateRequired,
    updateAvailable: !updateRequired && !!latest && compareVersions(installed, latest) < 0,
    storeUrl: p?.storeUrl ?? null,
    message: p?.message ?? null,
  };
}

export interface PolicyChange {
  app: ClientApp; platform: MobilePlatform; minSupportedVersion: string | null; latestVersion: string | null;
  storeUrl: string | null; message: string | null; reason: string;
}

export function policyProblems(c: Omit<PolicyChange, 'reason'>): string[] {
  const out: string[] = [];
  if (c.minSupportedVersion && c.latestVersion && compareVersions(c.minSupportedVersion, c.latestVersion) > 0)
    out.push('The minimum version can’t be higher than the latest version.');
  if (c.minSupportedVersion && !c.storeUrl) out.push('Add the store link: people below the minimum must be able to update.');
  if (c.minSupportedVersion && !c.message) out.push('Add a message explaining why the update is needed.');
  return out;
}

export async function requestPolicyChange(db: Db, actor: AuthContext, c: PolicyChange, requestId: string) {
  const { reason, ...policy } = c;
  const problems = policyProblems(policy);
  if (problems.length) throw new AppError('VALIDATION_FAILED', problems.join(' '), { problems });
  const pending = await db.query<{ ref: string }>(
    `select ref from public.approval_requests where action = 'app_release.change' and status in ('pending', 'escalated')
        and payload ->> 'app' = $1 and payload ->> 'platform' = $2`,
    [c.app, c.platform],
  );
  if (pending.rows[0]) throw new AppError('CONFLICT', `${pending.rows[0].ref} is already waiting for a decision on this app.`);
  const approval = await requestApproval(db, {
    action: 'app_release.change', payload: { ...policy }, reason, requestedBy: actor.userId, requesterRole: actor.staffRole,
    dueInSeconds: 4 * 3600, requestId,
  });
  return { approvalRef: approval.ref, status: 'pending' as const };
}

export async function executePolicyChange(tx: Queryable, payload: Record<string, unknown>, decidedBy: string, ref: string) {
  const p = payload as unknown as Omit<PolicyChange, 'reason'>;
  const before = await tx.query(`select ${COLS} from public.app_release_policies where app = $1 and platform = $2 for update`, [p.app, p.platform]);
  await tx.query(
    `insert into public.app_release_policies (app, platform, min_supported_version, latest_version, store_url, message, updated_by, approval_ref)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     on conflict (app, platform) do update set min_supported_version = excluded.min_supported_version, latest_version = excluded.latest_version,
       store_url = excluded.store_url, message = excluded.message, updated_by = excluded.updated_by, approval_ref = excluded.approval_ref`,
    [p.app, p.platform, p.minSupportedVersion, p.latestVersion, p.storeUrl, p.message, decidedBy, ref],
  );
  await recordAudit(tx, {
    actorId: decidedBy, actorKind: 'staff', action: 'app_release.changed', actionGroup: 'platform_settings',
    accountType: 'app_release', accountId: `${p.app}/${p.platform}`, before: before.rows[0] ?? null, after: p, approvalRef: ref,
  });
}

export async function pendingByKey(db: Db): Promise<Map<string, string>> {
  const r = await db.query<{ key: string; ref: string }>(
    `select (payload ->> 'app') || '/' || (payload ->> 'platform') as key, ref from public.approval_requests
      where action = 'app_release.change' and status in ('pending', 'escalated')`,
  );
  return new Map(r.rows.map((x) => [x.key, x.ref]));
}

export type { AppDeps };
