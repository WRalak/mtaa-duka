'use server';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import type { StaffRole } from '@mtaani/types';
import { revalidatePath } from 'next/cache';

export type FormState = { error?: string; done?: string; approvalRef?: string } | undefined;

export async function inviteStaff(_prev: FormState, form: FormData): Promise<FormState> {
  const s = await requireStaffSession();
  const body = {
    fullName: String(form.get('fullName') ?? '').trim(),
    email: String(form.get('email') ?? '').trim().toLowerCase(),
    role: String(form.get('role')) as StaffRole,
    region: String(form.get('region') ?? '').trim(),
  };
  try {
    const out = unwrap(await apiFor(s.accessToken).POST('/v1/admin/staff/invites', { params: { header: { 'idempotency-key': String(form.get('key')) } }, body }));
    revalidatePath('/staff');
    revalidatePath('/staff/invite');
    return out.status === 'invited'
      ? { done: `Invitation sent to ${body.email}.` }
      : { done: `This role needs a second Super admin. Request ${out.approval.ref} is in the Approvals inbox.`, approvalRef: out.approval.ref };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Could not send the invitation.' };
  }
}

export async function revokeInvite(form: FormData) {
  const s = await requireStaffSession();
  unwrap(await apiFor(s.accessToken).DELETE('/v1/admin/staff/invites/{userId}', { params: { path: { userId: String(form.get('userId')) } } }));
  revalidatePath('/staff/invite');
}

export async function requestMfaReset(_prev: FormState, form: FormData): Promise<FormState> {
  const s = await requireStaffSession();
  const reason = String(form.get('reason') ?? '').trim();
  if (reason.length < 5) return { error: 'Say why, e.g. “Phone stolen, confirmed by call”.' };
  try {
    const out = unwrap(await apiFor(s.accessToken).POST('/v1/admin/staff/{userId}/mfa-reset', {
      params: { path: { userId: String(form.get('userId')) }, header: { 'idempotency-key': String(form.get('key')) } }, body: { reason },
    }));
    return { done: `Request ${out.approval.ref} sent. Another Super admin must approve it.`, approvalRef: out.approval.ref };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Could not request the reset.' };
  }
}
