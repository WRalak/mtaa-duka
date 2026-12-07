import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { can } from '@mtaani/permissions';
import { formatWhenEat } from '@mtaani/shared-utils';
import Link from 'next/link';

const groups = [
  ['', 'All'], ['money', 'Money & ledger'], ['holds_and_approvals', 'Holds & approvals'], ['staff_and_roles', 'Staff & roles'],
  ['sign_ins', 'Sign-ins'], ['sensitive_views', 'Sensitive data views'], ['verification', 'Verification'],
] as const;

type Search = { from?: string; to?: string; actor?: string; action?: string; actionGroup?: string; accountId?: string; transaction?: string; id?: string };

/** A18 Audit log: filter by date, administrator, action, account and transaction. Entries can't be edited or deleted. */
export default async function AuditPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const s = await requireStaffSession();
  const query = {
    limit: 100,
    ...(sp.from ? { from: new Date(sp.from).toISOString() } : {}),
    ...(sp.to ? { to: new Date(sp.to).toISOString() } : {}),
    ...(sp.actor ? { actor: sp.actor } : {}),
    ...(sp.action ? { action: sp.action } : {}),
    ...(sp.actionGroup ? { actionGroup: sp.actionGroup } : {}),
    ...(sp.accountId ? { accountId: sp.accountId } : {}),
    ...(sp.transaction ? { transaction: sp.transaction } : {}),
  };
  const { items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/audit', { params: { query } }));
  const selected = items.find((i) => String(i.id) === sp.id) ?? items[0] ?? null;
  const seesAll = can(s.staffRole, 'audit.view_all');
  const input = 'h-10 rounded-[10px] border-[1.5px] border-line bg-white px-3 text-sm';
  const qs = (extra: Record<string, string>) => new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v)), ...extra } as Record<string, string>).toString();

  return (
    <>
      <PageHeader title="Audit log" sub={`Every staff and system action, including views of sensitive data. ${seesAll ? 'You can see every entry.' : 'You can see your own actions.'}`} />
      <form className="grid grid-cols-1 gap-3 rounded-[14px] border border-line bg-white p-4 md:grid-cols-3 xl:grid-cols-6" method="get">
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">From<input type="datetime-local" name="from" defaultValue={sp.from} className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">To<input type="datetime-local" name="to" defaultValue={sp.to} className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">Administrator (user ID)<input name="actor" defaultValue={sp.actor} disabled={!seesAll} className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">Action<input name="action" defaultValue={sp.action} placeholder="e.g. staff.invited" className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">Account<input name="accountId" defaultValue={sp.accountId} placeholder="Customer, shop, rider or staff ID" className={input} /></label>
        <label className="flex flex-col gap-1 text-[13px] font-semibold text-ink-2">Transaction<input name="transaction" defaultValue={sp.transaction} placeholder="Order, M-Pesa code, approval, hold" className={input} /></label>
        <div className="flex flex-wrap items-center gap-2 md:col-span-3 xl:col-span-6">
          <span className="text-xs text-ink-3">Action groups:</span>
          {groups.map(([g, label]) => (
            <Link key={g} href={`/audit?${qs({ actionGroup: g })}`} className={`inline-flex h-[30px] items-center rounded-full border px-2.5 text-xs font-semibold no-underline ${(sp.actionGroup ?? '') === g ? 'border-green-700 bg-green-700 text-white' : 'border-line bg-white text-ink'}`}>{label}</Link>
          ))}
          <span className="flex-1" />
          <button type="submit" className="h-10 rounded-[10px] bg-green-700 px-3.5 text-sm font-bold text-white">Apply filters</button>
        </div>
      </form>
      <div className="flex flex-wrap items-start gap-4">
        <section className="min-w-0 flex-[999_1_700px] overflow-x-auto rounded-[14px] border border-line bg-white">
          <table className="w-full min-w-[900px] border-collapse">
            <thead><tr><Th>Time</Th><Th>Who</Th><Th>Action</Th><Th>Account</Th><Th>Transaction</Th><Th>Approval</Th></tr></thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id} className={selected?.id === e.id ? 'bg-[#FFFBEB]' : ''}>
                  <Td><Link href={`/audit?${qs({ id: String(e.id) })}`} className="text-ink">{formatWhenEat(new Date(e.at))}</Link></Td>
                  <Td>{e.actorKind === 'system' ? 'System' : <>{e.actorId?.slice(0, 8)} {e.actorRole ? <Badge>{e.actorRole.replace('_', ' ')}</Badge> : null}</>}</Td>
                  <Td>{e.action}</Td>
                  <Td>{e.accountType ? `${e.accountType} · ${e.accountId?.slice(0, 8)}` : '—'}</Td>
                  <Td>{e.transactionRef ?? '—'}</Td>
                  <Td>{e.approvalRef ? <Link href={`/approvals?ref=${e.approvalRef}`}>{e.approvalRef}</Link> : '—'}</Td>
                </tr>
              ))}
              {items.length === 0 ? <tr><Td className="text-ink-3">No entries match these filters.</Td></tr> : null}
            </tbody>
          </table>
        </section>
        {selected ? (
          <div className="flex min-w-0 max-w-[400px] flex-[1_1_340px] flex-col">
            <Panel title={`Entry #${selected.id}`}>
              <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
                {[['When', new Date(selected.at).toLocaleString('en-KE', { timeZone: 'Africa/Nairobi' })], ['Who', selected.actorId ?? 'System'], ['Action', selected.action],
                  ['Account', selected.accountId ?? '—'], ['Transaction', selected.transactionRef ?? '—'], ['Request ID', selected.requestId ?? '—']].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4"><span className="text-xs text-ink-3">{k}</span><span className="break-all text-right">{v}</span></div>
                ))}
                <span className="text-[11px] font-bold uppercase tracking-[.08em] text-ink-3">Before → after</span>
                <pre className="m-0 overflow-x-auto rounded-xl border border-line bg-[#FBFAF6] p-3 text-xs">{JSON.stringify({ before: selected.before, after: selected.after }, null, 2)}</pre>
              </div>
            </Panel>
          </div>
        ) : null}
      </div>
    </>
  );
}
