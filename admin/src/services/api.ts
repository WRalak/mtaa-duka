import 'server-only';
import { createMtaaniClient } from '@mtaani/api-client';
import { apiUrl } from '@/utils/env';

/** Typed API client for Server Components and Server Actions, authenticated as the signed-in staff member. */
export function apiFor(accessToken: string) {
  return createMtaaniClient({ baseUrl: apiUrl(), getAccessToken: async () => accessToken });
}

export class ApiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

/** Unwraps an openapi-fetch result, turning the API error envelope into an ApiError. */
export function unwrap<T>(r: { data?: T; error?: unknown; response: Response }): T {
  if (r.error !== undefined || !r.response.ok) {
    const e = (r.error ?? {}) as { error?: { code?: string; message?: string } };
    throw new ApiError(e.error?.code ?? `HTTP_${r.response.status}`, e.error?.message ?? 'Something went wrong. Please try again.');
  }
  return r.data as T;
}
