'use server';
import { apiFor, ApiError, unwrap } from '@/services/api';
import { requireSignedIn } from '@/services/session';

/** A24 → access: the API activates the invited staff member once their session is AAL2. */
export async function activateStaff(): Promise<{ ok: true } | { ok: false; message: string }> {
  const { accessToken } = await requireSignedIn();
  try {
    unwrap(await apiFor(accessToken).POST('/v1/staff/me/activate'));
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof ApiError ? e.message : 'Could not finish set-up.' };
  }
}
