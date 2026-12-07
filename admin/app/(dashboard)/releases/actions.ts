'use server';
import { releaseFormToBody } from '@/features/service-areas';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { revalidatePath } from 'next/cache';

export type ReleaseState = { error?: string; done?: string; approvalRef?: string } | undefined;

/** Every change to an app's version rule waits for a second person (Operations manager or Super admin). */
export async function requestReleaseChange(_prev: ReleaseState, form: FormData): Promise<ReleaseState> {
  const s = await requireStaffSession();
  const parsed = releaseFormToBody(form);
  if ('error' in parsed) return { error: parsed.error };
  try {
    const r = unwrap(await apiFor(s.accessToken).POST('/v1/admin/app-releases/change-requests', { params: { header: { 'idempotency-key': String(form.get('key')) } }, body: parsed.body }));
    revalidatePath('/releases');
    return { done: 'Sent for approval.', approvalRef: r.approvalRef };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : 'Could not send the change.' };
  }
}
