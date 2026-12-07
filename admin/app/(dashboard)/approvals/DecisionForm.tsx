'use client';
import { Button, Notice } from '@/components/forms';
import { useActionState } from 'react';
import { decide, type DecisionState } from './actions';

export function DecisionForm({ approvalRef, idemKey, canDecide, reason }: { approvalRef: string; idemKey: string; canDecide: boolean; reason: string | null }) {
  const [state, action, pending] = useActionState<DecisionState, FormData>(decide, undefined);
  if (!canDecide) return <span className="text-xs text-ink-3">{reason}</span>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="ref" value={approvalRef} />
      <input type="hidden" name="key" value={idemKey} />
      <label htmlFor="note" className="text-[13px] font-semibold text-ink-2">Decision note (required · saved to audit log)</label>
      <textarea id="note" name="note" rows={3} placeholder="Why you approve or reject…" className="rounded-[14px] border-[1.5px] border-line bg-white p-3 text-sm outline-none focus:border-green-700" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" name="decision" value="approve" disabled={pending}>Approve</Button>
        <Button size="sm" kind="secondary" name="decision" value="reject" disabled={pending}>Reject</Button>
      </div>
      {state?.error ? <Notice tone="err">{state.error}</Notice> : null}
      {state?.done ? <Notice tone="ok">{state.done}</Notice> : null}
    </form>
  );
}
