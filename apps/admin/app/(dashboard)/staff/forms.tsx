'use client';
import { Button, Field, Notice, TextInput } from '@/components/forms';
import { permissionsFor, roleInfo } from '@/components/permissions';
import type { StaffRole } from '@mtaani/types';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { inviteStaff, requestMfaReset, type FormState } from './actions';

const grantView = { yes: <span className="text-ok">✓</span>, no: <span className="text-ink-3">—</span>, '2nd': <span className="rounded-md bg-warn-bg px-2 py-0.5 text-[11px] font-bold text-warn">+ 2nd approver</span>, masked: <span className="text-xs">masked</span>, ticket: <span className="text-xs">on a ticket</span>, 'with-finance': <span className="text-xs">+ Finance</span> } as const;

/** A22 New staff member form with the permission preview for the chosen role. */
export function InviteForm({ idemKey }: { idemKey: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteStaff, undefined);
  const [role, setRole] = useState<StaffRole>('customer_support');
  return (
    <div className="flex flex-wrap items-start gap-4">
      <form action={action} className="flex min-w-0 flex-[999_1_520px] flex-col gap-4 rounded-[14px] border border-line bg-white p-[18px]">
        <h3 className="m-0 text-[15px] font-bold">New staff member</h3>
        <input type="hidden" name="key" value={idemKey} />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Field label="Full name" htmlFor="fn"><TextInput id="fn" name="fullName" required minLength={2} /></Field>
          <Field label="Work email" htmlFor="em" hint="Must be an @mtaani.co.ke address."><TextInput id="em" name="email" type="email" required pattern=".+@mtaani\.co\.ke" /></Field>
        </div>
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Role · one per person (PRD §7)</legend>
          <div className="rounded-lg border border-line px-3.5">
            {roleInfo.map((r) => (
              <label key={r.role} className="flex cursor-pointer items-start gap-3 border-b border-line-2 py-3 last:border-0">
                <input type="radio" name="role" value={r.role} checked={role === r.role} onChange={() => setRole(r.role)} className="mt-1 accent-green-700" />
                <span className="flex flex-col gap-0.5"><b className="text-sm">{r.label}</b><span className="text-xs text-ink-3">{r.description}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Region" htmlFor="rg"><TextInput id="rg" name="region" required defaultValue="All regions" /></Field>
        {role === 'super_admin' || role === 'finance_manager' ? <Notice tone="warn">This role needs a second Super admin. Sending creates a request in the Approvals inbox; the invite email goes out when it’s approved.</Notice> : null}
        {state?.error ? <Notice tone="err">{state.error}</Notice> : null}
        {state?.done ? <Notice tone="ok">{state.done} {state.approvalRef ? <Link href={`/approvals?view=requested_by_me&ref=${state.approvalRef}`}>Open request</Link> : null}</Notice> : null}
        <div className="flex gap-2"><Button size="sm" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send invite'}</Button><Link href="/staff" className="inline-flex h-10 items-center rounded-[10px] border-[1.5px] border-green-700 px-3.5 text-sm font-bold text-green-700 no-underline">Cancel</Link></div>
      </form>
      <section className="flex min-w-0 max-w-[440px] flex-[1_1_360px] flex-col rounded-[14px] border border-line bg-white">
        <header className="border-b border-line-2 px-[18px] py-3.5"><h3 className="m-0 text-[15px] font-bold">What {roleInfo.find((r) => r.role === role)?.label} can do</h3></header>
        <div className="px-[18px] py-1">
          {permissionsFor(role).map((p) => (
            <div key={p.action} className="flex items-center justify-between border-b border-line-2 py-2.5 text-sm last:border-0"><span>{p.action}</span>{grantView[p.grant]}</div>
          ))}
        </div>
        <p className="m-0 px-[18px] pb-4 text-xs text-ink-3">From the permission matrix on A15. “+ 2nd approver” actions go to the Approvals inbox.</p>
      </section>
    </div>
  );
}

export function MfaResetForm({ userId, idemKey }: { userId: string; idemKey: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestMfaReset, undefined);
  return (
    <form action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="key" value={idemKey} />
      <div className="flex gap-2">
        <input name="reason" placeholder="Reason for authenticator reset" className="h-9 min-w-[200px] flex-1 rounded-[10px] border-[1.5px] border-line px-2.5 text-xs" />
        <Button size="sm" kind="secondary" disabled={pending}>Request reset</Button>
      </div>
      {state?.error ? <span className="text-xs font-semibold text-err">{state.error}</span> : null}
      {state?.done ? <span className="text-xs text-ok">{state.done}</span> : null}
    </form>
  );
}
