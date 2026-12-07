import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { PERMISSIONS, roleLabel } from '@mtaani/permissions';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { formatWhenEat } from '@mtaani/utils';
import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { DecisionForm } from './DecisionForm';

const views = [
  ['waiting_for_me', 'Waiting for me'], ['pending', 'All pending'], ['escalated', 'Escalated'],
  ['approved', 'Approved'], ['rejected', 'Rejected'], ['requested_by_me', 'Requested by me'],
] as const;
type View = (typeof views)[number][0];

const statusBadge = { pending: <Badge tone="warn">Pending</Badge>, approved: <Badge tone="ok">✓ Approved</Badge>, rejected: <Badge tone="err">✕ Rejected</Badge>, escalated: <Badge tone="err">↑ Escalated</Badge>, cancelled: <Badge>Cancelled</Badge> } as const;
const actionLabel: Record<string, string> = {
  'staff.role_change': 'Grant a staff role', 'staff.mfa_reset': 'Reset an authenticator', 'refund.above_limit': 'Refund above KSh 2,000',
  'hold.place': 'Place a hold', 'hold.release': 'Release a hold', 'hold.outcome': 'Hold outcome', 'payout_destination.verify': 'Verify new payout number',
  'float.topup': 'B2C float top-up', 'case.decision': 'Case decision', 'config.publish': 'Fee or setting change', 'ledger.adjustment': 'Ledger correction',
  'verification.reject': 'Reject verification', 'account.restrict': 'Restrict an account',
  'service_area.activate': 'Activate a service area', 'service_area.change': 'Change a live service area', 'app_release.change': 'App version rule',
};

/** A16 Approvals inbox. */
export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ view?: string; ref?: string }> }) {
  const sp = await searchParams;
  const view: View = (views.find(([v]) => v === sp.view)?.[0] ?? 'waiting_for_me') as View;
  const s = await requireStaffSession();
  const api = apiFor(s.accessToken);
  const { items } = unwrap(await api.GET('/v1/admin/approvals', { params: { query: { view, limit: 50 } } }));
  const selected = sp.ref ? unwrap(await api.GET('/v1/admin/approvals/{ref}', { params: { path: { ref: sp.ref } } })) : items[0] ?? null;
  const own = selected?.requestedBy === s.userId;
  // Escalated requests: Super admins only (shared rule); pending: the roles the API recorded on the request.
  const allowed = selected
    ? (selected.status === 'escalated' ? PERMISSIONS['approvals.decide_escalated'] : selected.requiredRoles).includes(s.staffRole as never)
    : false;
  const open = selected && (selected.status === 'pending' || selected.status === 'escalated');

  return (
    <>
      <PageHeader title="Approvals inbox" sub="Maker–checker: sensitive actions wait here for a second, authorised person" />
      <div className="flex flex-wrap items-start gap-4">
        <section className="flex min-w-0 flex-[999_1_640px] flex-col rounded-[14px] border border-line bg-white">
          <nav className="flex gap-1 overflow-x-auto border-b border-line px-[18px]" aria-label="Views">
            {views.map(([v, label]) => (
              <Link key={v} href={`/approvals?view=${v}`} className={`-mb-px whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold no-underline ${v === view ? 'border-green-700 text-green-700' : 'border-transparent text-ink-3'}`}>{label}</Link>
            ))}
          </nav>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse">
              <thead><tr><Th>Request</Th><Th>Action</Th><Th>Reason</Th><Th>Needs</Th><Th>Status</Th></tr></thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.ref} className={selected?.ref === a.ref ? 'bg-[#FFFBEB]' : ''}>
                    <Td><Link href={`/approvals?view=${view}&ref=${a.ref}`} className="font-bold text-ink">{a.ref}</Link><div className="text-xs text-ink-3">{formatWhenEat(new Date(a.requestedAt))}</div></Td>
                    <Td>{actionLabel[a.action] ?? a.action}</Td>
                    <Td className="max-w-[280px]">{a.reason}</Td>
                    <Td>{(a.status === 'escalated' ? ['super_admin' as const] : a.requiredRoles).map(roleLabel).join(' or ')}</Td>
                    <Td>{statusBadge[a.status]}</Td>
                  </tr>
                ))}
                {items.length === 0 ? <tr><Td className="text-ink-3">Nothing here. Requests that need your decision appear in “Waiting for me”.</Td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
        {selected ? (
          <div className="flex min-w-0 max-w-[460px] flex-[1_1_360px] flex-col gap-4">
            <Panel title={`${selected.ref} · ${actionLabel[selected.action] ?? selected.action}`} aside={statusBadge[selected.status]}>
              <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
                <div className="flex justify-between gap-4"><span className="text-xs text-ink-3">Reason</span><span className="text-right">{selected.reason}</span></div>
                <div className="flex justify-between gap-4"><span className="text-xs text-ink-3">Requested</span><span>{formatWhenEat(new Date(selected.requestedAt))}</span></div>
                <div className="flex justify-between gap-4"><span className="text-xs text-ink-3">Due</span><span>{formatWhenEat(new Date(selected.dueAt))}</span></div>
                <div className="flex flex-col gap-1"><span className="text-xs text-ink-3">Details</span>
                  <pre className="m-0 overflow-x-auto rounded-xl border border-line bg-[#FBFAF6] p-3 text-xs">{JSON.stringify(selected.payload, null, 2)}</pre></div>
                {selected.decisionNote ? <div className="flex justify-between gap-4"><span className="text-xs text-ink-3">Decision note</span><span className="text-right">{selected.decisionNote}</span></div> : null}
                <div className="h-px bg-line-2" />
                <DecisionForm
                  approvalRef={selected.ref}
                  idemKey={randomUUID()}
                  canDecide={Boolean(open && !own && allowed)}
                  reason={!open ? 'This request has been decided.' : own ? 'You can’t decide on a request you made. Another authorised person must decide.' : 'Your role can’t decide this request.'}
                />
              </div>
            </Panel>
          </div>
        ) : null}
      </div>
    </>
  );
}
