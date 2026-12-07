'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { deactivate, requestActivation, saveArea, type AreaState } from './actions';

export interface AreaValues {
  id?: string;
  status?: 'draft' | 'active' | 'inactive';
  name: string;
  boundaryText: string;
  boundaryNote: string | null;
  deliveryFeeKsh: number | null;
  extraShopFeeKsh: number | null;
  distanceChargePerKmKsh: number | null;
  distanceChargeFromKm: number | null;
  maxShopsPerOrder: number | null;
  shopRequestRadiusM: number | null;
  orderingOpens: string | null;
  orderingCloses: string | null;
  acceptingOrders: boolean;
  locked: boolean;
}

const v = (n: number | string | null) => (n === null ? '' : String(n));

function Result({ state }: { state: AreaState }) {
  if (state?.error) return <Notice tone="err">{state.error}</Notice>;
  if (state?.done) {
    return (
      <Notice tone="ok">
        {state.done} {state.approvalRef ? <Link href={`/approvals?view=requested_by_me&ref=${state.approvalRef}`}>Open {state.approvalRef}</Link> : null}
        {state.id ? <Link href={`/neighbourhoods?id=${state.id}`}>Open the draft</Link> : null}
      </Notice>
    );
  }
  return null;
}

/** A27 editor: GeoJSON boundary (map drawing waits for the maps provider, A-9) and the area's settings. */
export function AreaForm({ values, cityId, idemKey }: { values: AreaValues; cityId: string; idemKey: string }) {
  const [state, action, pending] = useActionState<AreaState, FormData>(saveArea, undefined);
  const [boundary, setBoundary] = useState(values.boundaryText);
  const live = values.status === 'active';
  const num = (name: keyof AreaValues, label: string, hint?: string, unit?: string) => (
    <Field label={unit ? `${label} (${unit})` : label} htmlFor={name} hint={hint}>
      <TextInput id={name} name={name} type="number" inputMode="decimal" min={0} step="any" defaultValue={v(values[name] as number | null)} disabled={values.locked} />
    </Field>
  );
  return (
    <form action={action} className="flex flex-col gap-4 px-[18px] py-4">
      <input type="hidden" name="key" value={idemKey} />
      <input type="hidden" name="cityId" value={cityId} />
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <Field label="Neighbourhood name" htmlFor="name"><TextInput id="name" name="name" required minLength={2} maxLength={80} defaultValue={values.name} disabled={values.locked} /></Field>
      <Field label="Boundary (GeoJSON)" htmlFor="boundary" hint="Polygon or MultiPolygon, longitude then latitude, up to 5,000 points. Paste it or choose a .geojson file. Add a boundary only once it has been approved.">
        <textarea id="boundary" name="boundary" rows={6} value={boundary} onChange={(e) => setBoundary(e.target.value)} disabled={values.locked}
          className="rounded-[14px] border-[1.5px] border-line bg-white p-3 font-mono text-xs outline-none focus:border-green-700" />
        <input type="file" accept=".geojson,.json,application/geo+json,application/json" aria-label="Choose a GeoJSON file" disabled={values.locked}
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) setBoundary(await f.text()); }} className="text-xs" />
      </Field>
      <Field label="Where the boundary came from" htmlFor="boundaryNote" hint="For the approver: who agreed it and when.">
        <TextInput id="boundaryNote" name="boundaryNote" maxLength={500} defaultValue={v(values.boundaryNote)} disabled={values.locked} />
      </Field>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {num('deliveryFeeKsh', 'Delivery fee', 'Charged to the customer. Pricing is still open (B-6).', 'KSh')}
        {num('extraShopFeeKsh', 'Extra shop fee', 'Per additional shop in one order.', 'KSh')}
        {num('distanceChargePerKmKsh', 'Distance charge', 'Optional.', 'KSh / km')}
        {num('distanceChargeFromKm', 'Distance charge starts at', undefined, 'km')}
        {num('maxShopsPerOrder', 'Max shops per order')}
        {num('shopRequestRadiusM', 'Shop request radius', undefined, 'm')}
        <Field label="Ordering opens (EAT, 24-hour)" htmlFor="orderingOpens"><TextInput id="orderingOpens" name="orderingOpens" type="time" defaultValue={v(values.orderingOpens)} disabled={values.locked} /></Field>
        <Field label="Ordering closes (EAT, 24-hour)" htmlFor="orderingCloses"><TextInput id="orderingCloses" name="orderingCloses" type="time" defaultValue={v(values.orderingCloses)} disabled={values.locked} /></Field>
      </div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="acceptingOrders" defaultChecked={values.acceptingOrders} disabled={values.locked} className="h-5 w-5 accent-green-700" />
        <span><b>Taking orders</b> <span className="text-ink-3">— turn off to pause an area (e.g. heavy rain)</span></span></label>
      {live ? <Field label="Reason for the change (required for a live area)" htmlFor="reason"><TextInput id="reason" name="reason" maxLength={500} disabled={values.locked} /></Field> : null}
      {live ? <Notice tone="warn">This area is live. Saving sends the change to a Finance manager or Super admin for approval; the current settings keep working until then.</Notice> : null}
      <Result state={state} />
      {values.locked ? <span className="text-xs text-ink-3">A request for this area is waiting in the Approvals inbox, so it can’t be edited until that is decided.</span> : (
        <div><Button size="sm" type="submit" disabled={pending}>{pending ? 'Saving…' : values.id ? (live ? 'Send change for approval' : 'Save') : 'Save draft'}</Button></div>
      )}
    </form>
  );
}

function ReasonAction({ id, idemKey, label, busyLabel, kind, run, placeholder }: { id: string; idemKey: string; label: string; busyLabel: string; kind: 'primary' | 'danger'; run: typeof requestActivation; placeholder: string }) {
  const [state, action, pending] = useActionState<AreaState, FormData>(run, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="key" value={idemKey} />
      <TextInput name="reason" aria-label={`${label}: reason`} placeholder={placeholder} maxLength={500} />
      <div><Button size="sm" kind={kind === 'danger' ? 'secondary' : 'primary'} className={kind === 'danger' ? 'border-err text-err' : ''} type="submit" disabled={pending}>{pending ? busyLabel : label}</Button></div>
      <Result state={state} />
    </form>
  );
}

export function ActivationForm({ id, idemKey }: { id: string; idemKey: string }) {
  return <ReasonAction id={id} idemKey={idemKey} label="Request activation" busyLabel="Sending…" kind="primary" run={requestActivation} placeholder="Why now, and who approved the boundary" />;
}
export function DeactivateForm({ id, idemKey }: { id: string; idemKey: string }) {
  return <ReasonAction id={id} idemKey={idemKey} label="Switch off now" busyLabel="Switching off…" kind="danger" run={deactivate} placeholder="Why it is being switched off" />;
}
