'use server';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { revalidatePath } from 'next/cache';

export type DecisionState = { error?: string; done?: string } | undefined;

/** Approve or reject with a note. The idempotency key is minted when the form renders, so a double submit is one decision. */
export async function decide(_prev: DecisionState, form: FormData): Promise<DecisionState> {
  const s = await requireStaffSession();
  const ref = String(form.get('ref'));
  const decision = form.get('decision') === 'reject' ? 'reject' : 'approve';
  const note = String(form.get('note') ?? '').trim();
  if (note.length < 3) return { error: 'Write a short note: why you approve or reject.' };
  const api = apiFor(s.accessToken);
  const opts = { params: { path: { ref }, header: { 'idempotency-key': String(form.get('key')) } }, body: { note } };
  try {
    unwrap(decision === 'approve' ? await api.POST('/v1/admin/approvals/{ref}/approve', opts) : await api.POST('/v1/admin/approvals/{ref}/reject', opts));
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Could not record the decision.' };
  }
  revalidatePath('/approvals');
  return { done: decision === 'approve' ? `${ref} approved.` : `${ref} rejected.` };
}
