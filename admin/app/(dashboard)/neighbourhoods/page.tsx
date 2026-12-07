import { Badge } from '@/components/Badge';
import { PageHeader, Td, Th } from '@/components/PageHeader';
import { Panel } from '@/components/Panel';
import { Notice } from '@/components/forms';
import { activationGaps } from '@/features/service-areas';
import { apiFor, unwrap } from '@/services/api';
import { canSee } from '@/permissions/rbac';
import { requireStaffSession } from '@/services/session';
import { redirect } from 'next/navigation';
import { formatWhenEat } from '@mtaani/utils';
import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { ActivationForm, AreaForm, DeactivateForm, type AreaValues } from './forms';

const statusBadge = { draft: <Badge tone="warn">Draft</Badge>, active: <Badge tone="ok">Active</Badge>, inactive: <Badge>Inactive</Badge> } as const;

/**
 * A13 Neighbourhoods / A27 Service areas. Each neighbourhood is its own boundary: nothing is pre-filled, and an area
 * only takes orders after a second person approves its activation (B-1 / A-8). Nairobi is the pilot city.
 */
export default async function NeighbourhoodsPage({ searchParams }: { searchParams: Promise<{ id?: string; new?: string }> }) {
  const sp = await searchParams;
  const s = await requireStaffSession();
  if (!canSee('/neighbourhoods', s.staffRole)) redirect('/');
  const { cities, items } = unwrap(await apiFor(s.accessToken).GET('/v1/admin/service-areas'));
  const city = cities.find((c) => c.status === 'pilot') ?? cities[0];
  const selected = sp.new ? null : items.find((a) => a.id === sp.id) ?? items[0] ?? null;
  const creating = Boolean(sp.new) || !selected;
  const values: AreaValues = selected
    ? { ...selected, boundaryText: selected.boundary ? JSON.stringify(selected.boundary, null, 2) : '', locked: Boolean(selected.pendingApprovalRef) }
    : { name: '', boundaryText: '', boundaryNote: null, deliveryFeeKsh: null, extraShopFeeKsh: null, distanceChargePerKmKsh: null, distanceChargeFromKm: null, maxShopsPerOrder: null, shopRequestRadiusM: null, orderingOpens: null, orderingCloses: null, acceptingOrders: true, locked: false };
  const gaps = selected ? activationGaps(selected) : [];

  return (
    <>
      <PageHeader title={`Service areas${city ? ` · ${city.name}` : ''}`} sub="Each neighbourhood is its own boundary. Customers inside an active area can order; everyone else sees “We’re not in your area yet” (C06). Going live, or changing a live area, needs a second person’s approval.">
        <Link href="/neighbourhoods?new=1" className="inline-flex h-10 items-center rounded-[10px] bg-green-700 px-3.5 text-sm font-bold text-white no-underline">+ New area</Link>
      </PageHeader>
      {!items.some((a) => a.status === 'active') ? (
        <Notice tone="warn" title={`Pilot city: ${city?.name ?? 'not set'}.`}>No area is active, so nobody can order yet. Add a neighbourhood’s boundary only once it has been approved (B-1 / A-8). Never draw the whole city as one area.</Notice>
      ) : null}
      <div className="flex flex-wrap items-start gap-4">
        <section className="flex min-w-0 flex-[1_1_420px] flex-col rounded-[14px] border border-line bg-white">
          <header className="border-b border-line-2 px-[18px] py-3.5"><h3 className="m-0 text-[15px] font-bold">Areas</h3></header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse">
              <thead><tr><Th>Area</Th><Th>Status</Th><Th right>Size</Th><Th>Updated</Th></tr></thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className={selected?.id === a.id && !creating ? 'bg-[#FFFBEB]' : ''}>
                    <Td><Link href={`/neighbourhoods?id=${a.id}`} className="font-bold text-ink">{a.name}</Link>{a.pendingApprovalRef ? <div className="text-xs text-warn">Waiting for approval · {a.pendingApprovalRef}</div> : null}</Td>
                    <Td>{statusBadge[a.status]}{a.status === 'active' && !a.acceptingOrders ? <> <Badge tone="warn">Paused</Badge></> : null}</Td>
                    <Td right>{a.areaKm2 === null ? '—' : `${a.areaKm2.toFixed(2)} km²`}</Td>
                    <Td className="text-xs text-ink-3">{formatWhenEat(new Date(a.updatedAt))}</Td>
                  </tr>
                ))}
                {items.length === 0 ? <tr><Td className="text-ink-3">No service areas yet. Add a neighbourhood once its boundary has been approved.</Td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          {city ? (
            <Panel title={creating ? 'New area' : selected!.name} aside={creating ? <Badge tone="warn">Draft</Badge> : statusBadge[selected!.status]}>
              <AreaForm key={creating ? 'new' : `${selected!.id}-${selected!.version}`} values={creating ? { ...values, id: undefined, status: undefined } : values} cityId={city.id} idemKey={randomUUID()} />
            </Panel>
          ) : <Notice tone="err">No city is set up. The database migration seeds Nairobi; check it has run.</Notice>}
          {!creating && selected ? (
            <Panel title={selected.status === 'active' ? 'Switch off' : 'Go live'}>
              <div className="flex flex-col gap-3 px-[18px] py-4 text-sm">
                {selected.pendingApprovalRef ? (
                  <span>Waiting for approval: <Link href={`/approvals?view=pending&ref=${selected.pendingApprovalRef}`}>{selected.pendingApprovalRef}</Link>. Approver: someone other than the requester.</span>
                ) : selected.status === 'active' ? (
                  <>
                    <span>Switching off is immediate and logged. Customers inside see “We’re not in your area yet”; orders already placed carry on.</span>
                    <DeactivateForm id={selected.id} idemKey={randomUUID()} />
                  </>
                ) : gaps.length ? (
                  <Notice tone="warn">Before asking to go live, add: {gaps.join(', ')}.</Notice>
                ) : (
                  <>
                    <span>An Operations manager or Super admin who is not you approves it in the Approvals inbox. Then the area goes live and waitlisted customers inside it get one SMS.</span>
                    <ActivationForm id={selected.id} idemKey={randomUUID()} />
                  </>
                )}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
