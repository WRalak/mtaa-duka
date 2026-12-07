import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { apiFor, unwrap } from '@/services/api';
import { canSee } from '@/permissions/rbac';
import { requireStaffSession } from '@/services/session';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { ReleaseForm } from './ReleaseForm';

const APPS = [['customer', 'Mtaani'], ['shop', 'Mtaani Duka'], ['rider', 'Mtaani Rider']] as const;
const PLATFORMS = [['android', 'Android'], ['ios', 'iOS']] as const;

/** A28 App versions: the oldest version each app may run, per platform (H-8). Below it: CP-17 / SP-10 / RP-12. */
export default async function ReleasesPage({ searchParams }: { searchParams: Promise<{ app?: string; platform?: string }> }) {
  const sp = await searchParams;
  const s = await requireStaffSession();
  if (!canSee('/releases', s.staffRole)) redirect('/');
  const { items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/app-releases'));
  const find = (app: string, platform: string) => items.find((p) => p.app === app && p.platform === platform);
  const app = APPS.find(([a]) => a === sp.app) ?? APPS[0];
  const platform = PLATFORMS.find(([p]) => p === sp.platform) ?? PLATFORMS[0];
  const current = find(app[0], platform[0]);

  return (
    <>
      <PageHeader title="App versions" sub="Oldest version each app may run, set per platform. Below it the app shows “Update required” and the API refuses it. Every change needs a second person’s approval." />
      <Panel title="Policies" aside={<span className="text-xs text-ink-3">Each app and platform is set on its own</span>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead><tr><Th>App</Th><Th>Platform</Th><Th>Minimum supported</Th><Th>Latest</Th><Th>Store link</Th><Th>State</Th><Th /></tr></thead>
            <tbody>
              {APPS.flatMap(([a, name]) => PLATFORMS.map(([p, pl]) => {
                const row = find(a, p);
                return (
                  <tr key={`${a}-${p}`} className={a === app[0] && p === platform[0] ? 'bg-[#FFFBEB]' : ''}>
                    <Td><b>{name}</b></Td><Td>{pl}</Td>
                    <Td>{row?.minSupportedVersion ?? <span className="text-ink-3">Not set</span>}</Td>
                    <Td>{row?.latestVersion ?? <span className="text-ink-3">Not set</span>}</Td>
                    <Td className="max-w-[220px] truncate text-xs">{row?.storeUrl ?? '—'}</Td>
                    <Td>{row?.pendingApprovalRef ? <Badge tone="warn">Waiting · {row.pendingApprovalRef}</Badge> : row?.minSupportedVersion ? <Badge tone="ok">Gate on</Badge> : <Badge>Gate off</Badge>}</Td>
                    <Td><Link href={`/releases?app=${a}&platform=${p}`} className="text-sm font-bold">Change…</Link></Td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
        <p className="m-0 px-[18px] py-3 text-xs text-ink-3">“Gate off” = no minimum: every version is allowed. Versions are store versions (e.g. 1.4.0), not build numbers. Apps pick up a change within about a minute.</p>
      </Panel>
      <Panel title={`Request a change · ${app[1]} · ${platform[1]}`}>
        {current?.pendingApprovalRef ? (
          <p className="m-0 px-[18px] py-4 text-sm">A change is waiting for approval: <Link href={`/approvals?view=pending&ref=${current.pendingApprovalRef}`}>{current.pendingApprovalRef}</Link>. Only one request per app and platform can be open.</p>
        ) : (
          <ReleaseForm
            key={`${app[0]}-${platform[0]}`}
            title="New rule"
            idemKey={randomUUID()}
            values={{ app: app[0], platform: platform[0], minSupportedVersion: current?.minSupportedVersion ?? null, latestVersion: current?.latestVersion ?? null, storeUrl: current?.storeUrl ?? null, message: current?.message ?? null }}
          />
        )}
      </Panel>
    </>
  );
}
