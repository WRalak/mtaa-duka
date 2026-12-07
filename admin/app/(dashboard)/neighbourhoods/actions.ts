'use server';
import { areaFormToSettings, changedFields } from '@/features/service-areas';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { revalidatePath } from 'next/cache';

export type AreaState = { error?: string; done?: string; approvalRef?: string; id?: string } | undefined;

const fail = (e: unknown, fallback: string): AreaState => ({ error: e instanceof ApiError ? e.message : fallback });

/** Create a draft, or save changes. A live area's change goes to the Approvals inbox with a reason (Finance manager). */
export async function saveArea(_prev: AreaState, form: FormData): Promise<AreaState> {
  const s = await requireStaffSession();
  const parsed = areaFormToSettings(form);
  if ('error' in parsed) return { error: parsed.error };
  const api = apiFor(s.accessToken);
  const key = String(form.get('key'));
  const id = String(form.get('id') ?? '');
  try {
    if (!id) {
      const created = unwrap(await api.POST('/v1/admin/service-areas', { params: { header: { 'idempotency-key': key } }, body: { ...parsed.body, cityId: String(form.get('cityId')) } }));
      revalidatePath('/neighbourhoods');
      return { done: `${created.name} saved as a draft.`, id: created.id };
    }
    const current = unwrap(await api.GET('/v1/admin/service-areas/{id}', { params: { path: { id } } }));
    const changes = changedFields(current, parsed.body);
    if (Object.keys(changes).length === 0) return { done: 'Nothing changed.' };
    const reason = String(form.get('reason') ?? '').trim();
    if (current.status === 'active' && reason.length < 3) return { error: 'This area is live: say why it is changing. The change waits for approval.' };
    const r = await api.PATCH('/v1/admin/service-areas/{id}', { params: { path: { id }, header: { 'idempotency-key': key } }, body: { ...changes, ...(reason ? { reason } : {}) } });
    const data = unwrap(r) as { approvalRef?: string };
    revalidatePath('/neighbourhoods');
    return data.approvalRef ? { done: 'Change sent for approval. The live settings stay until it is approved.', approvalRef: data.approvalRef } : { done: 'Saved.' };
  } catch (e) {
    return fail(e, 'Could not save the area.');
  }
}

export async function requestActivation(_prev: AreaState, form: FormData): Promise<AreaState> {
  const s = await requireStaffSession();
  const reason = String(form.get('reason') ?? '').trim();
  if (reason.length < 3) return { error: 'Say why this area should go live (e.g. who approved the boundary).' };
  try {
    const r = unwrap(await apiFor(s.accessToken).POST('/v1/admin/service-areas/{id}/activation-requests', {
      params: { path: { id: String(form.get('id')) }, header: { 'idempotency-key': String(form.get('key')) } }, body: { reason },
    }));
    revalidatePath('/neighbourhoods');
    return { done: 'Activation sent for approval.', approvalRef: r.approvalRef };
  } catch (e) {
    return fail(e, 'Could not request activation.');
  }
}

/** Stopping is always safe, so it takes effect at once; the reason is logged. */
export async function deactivate(_prev: AreaState, form: FormData): Promise<AreaState> {
  const s = await requireStaffSession();
  const reason = String(form.get('reason') ?? '').trim();
  if (reason.length < 3) return { error: 'Say why the area is being switched off.' };
  try {
    unwrap(await apiFor(s.accessToken).POST('/v1/admin/service-areas/{id}/deactivate', {
      params: { path: { id: String(form.get('id')) }, header: { 'idempotency-key': String(form.get('key')) } }, body: { reason },
    }));
    revalidatePath('/neighbourhoods');
    return { done: 'Area switched off. Customers there now see “not in your area yet”.' };
  } catch (e) {
    return fail(e, 'Could not switch the area off.');
  }
}
