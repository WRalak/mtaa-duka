'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import Link from 'next/link';
import { useActionState } from 'react';
import { requestReleaseChange, type ReleaseState } from './actions';

export interface ReleaseValues {
  app: 'customer' | 'shop' | 'rider';
  platform: 'android' | 'ios';
  minSupportedVersion: string | null;
  latestVersion: string | null;
  storeUrl: string | null;
  message: string | null;
}

/** A28 change request for one app and platform. */
export function ReleaseForm({ values, title, idemKey }: { values: ReleaseValues; title: string; idemKey: string }) {
  const [state, action, pending] = useActionState<ReleaseState, FormData>(requestReleaseChange, undefined);
  return (
    <form action={action} className="flex flex-col gap-3 px-[18px] py-4">
      <h4 className="m-0 text-sm font-bold">{title}</h4>
      <input type="hidden" name="key" value={idemKey} />
      <input type="hidden" name="app" value={values.app} />
      <input type="hidden" name="platform" value={values.platform} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Minimum supported version" htmlFor="min" hint="Empty = no minimum (gate off)."><TextInput id="min" name="minSupportedVersion" placeholder="1.2.0" defaultValue={values.minSupportedVersion ?? ''} /></Field>
        <Field label="Latest version in the store" htmlFor="latest" hint="Offers the optional update."><TextInput id="latest" name="latestVersion" placeholder="1.3.0" defaultValue={values.latestVersion ?? ''} /></Field>
      </div>
      <Field label="Store link" htmlFor="store"><TextInput id="store" name="storeUrl" type="url" placeholder="https://…" defaultValue={values.storeUrl ?? ''} /></Field>
      <Field label="Message on the update screen (optional, up to 300 characters)" htmlFor="msg">
        <textarea id="msg" name="message" rows={2} maxLength={300} defaultValue={values.message ?? ''} className="rounded-[14px] border-[1.5px] border-line bg-white p-3 text-sm outline-none focus:border-green-700" />
      </Field>
      <Field label="Reason (for the approver)" htmlFor="reason"><TextInput id="reason" name="reason" maxLength={500} required /></Field>
      <Notice tone="warn">Raising the minimum blocks everyone on older versions at once. Check the new version is live in the store first. Riders are blocked only after their current job ends.</Notice>
      {state?.error ? <Notice tone="err">{state.error}</Notice> : null}
      {state?.done ? <Notice tone="ok">{state.done} {state.approvalRef ? <Link href={`/approvals?view=requested_by_me&ref=${state.approvalRef}`}>Open {state.approvalRef}</Link> : null}</Notice> : null}
      <div><Button size="sm" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send for approval'}</Button></div>
    </form>
  );
}
