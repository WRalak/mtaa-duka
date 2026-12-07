import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { apiFor, unwrap } from '@/services/api';
import { canSee } from '@/permissions/rbac';
import { requireStaffSession } from '@/services/session';
import { redirect } from 'next/navigation';
import { formatWhenEat } from '@mtaani/utils';

const tone: Record<string, 'ok' | 'warn' | 'err' | 'neutral'> = { scheduled: 'warn', processing: 'warn', completed: 'ok', downloaded: 'ok', failed: 'err', cancelled: 'neutral' };
const appLabel = { customer: 'Customer', shop: 'Shop', rider: 'Rider' } as const;

/**
 * A29 / AP-9 Privacy requests: account deletions and data exports people asked for in the apps (CP-13).
 * Read-only. Account ids are masked by the API; names and phone numbers are never shown here.
 */
export default async function PrivacyRequestsPage() {
  const s = await requireStaffSession();
  if (!canSee('/privacy-requests', s.staffRole)) redirect('/');
  const { items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/privacy-requests'));
  return (
    <>
      <PageHeader title="Privacy requests" sub="Account deletions and data exports asked for in the apps. People start, cancel and download these themselves; this page is for answering questions and spotting failures." />
      <Panel title="Requests">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse">
            <thead><tr><Th>Type</Th><Th>App</Th><Th>Account</Th><Th>Status</Th><Th>Requested</Th><Th>Deletes on</Th><Th>Finished</Th></tr></thead>
            <tbody>
              {items.map((r) => (
                <tr key={`${r.kind}-${r.id}`}>
                  <Td><b>{r.kind === 'deletion' ? 'Deletion' : 'Export'}</b></Td>
                  <Td>{appLabel[r.app]}</Td>
                  <Td className="font-mono text-xs">{r.userId}</Td>
                  <Td><Badge tone={tone[r.status] ?? 'neutral'}>{r.status[0]!.toUpperCase() + r.status.slice(1)}</Badge></Td>
                  <Td className="text-xs">{formatWhenEat(new Date(r.requestedAt))}</Td>
                  <Td className="text-xs">{r.scheduledFor ? formatWhenEat(new Date(r.scheduledFor)) : '—'}</Td>
                  <Td className="text-xs">{r.completedAt ? formatWhenEat(new Date(r.completedAt)) : '—'}</Td>
                </tr>
              ))}
              {items.length === 0 ? <tr><Td className="text-ink-3">No requests yet.</Td></tr> : null}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="flex flex-wrap gap-4">
        <div className="min-w-0 flex-[1_1_380px]">
          <Panel title="What is kept after deletion" aside={<Badge tone="warn">Periods awaiting Kenyan counsel</Badge>}>
            <ul className="m-0 flex flex-col gap-1.5 px-[34px] py-4 text-sm">
              <li>Payment, refund and payout records</li><li>Fraud, risk and security records</li><li>Disputes and complaints</li><li>What the person agreed to, and when</li><li>Security log of account actions</li>
            </ul>
            <p className="m-0 px-[18px] pb-4 text-xs text-ink-3">Kept with restricted access, linked to an id with no name or phone. Periods are set by law and await legal confirmation (docs/legal/DATA_RETENTION.md).</p>
          </Panel>
        </div>
        <div className="min-w-0 flex-[1_1_380px]">
          <Panel title="Who sees this page">
            <p className="m-0 px-[18px] py-4 text-sm">Customer support and Super admin. Nobody can cancel, speed up or delete a request from here. Staff accounts are not deleted from the apps; they are removed through Staff.</p>
          </Panel>
        </div>
      </div>
    </>
  );
}
