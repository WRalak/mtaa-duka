'use server';
import { apiFor, unwrap } from '@/services/api';
import { requireStaffSession } from '@/services/session';
import { revalidatePath } from 'next/cache';

export async function endSession(form: FormData) {
  const s = await requireStaffSession();
  unwrap(await apiFor(s.accessToken).DELETE('/v1/staff/me/sessions/{id}', { params: { path: { id: String(form.get('id')) } } }));
  revalidatePath('/account/security');
}

export async function signOutOthers() {
  const s = await requireStaffSession();
  unwrap(await apiFor(s.accessToken).POST('/v1/staff/me/sessions/sign-out-others'));
  revalidatePath('/account/security');
}
