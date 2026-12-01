import { ERROR_CODES } from '@mtaani/types';
import { z } from 'zod';

/** Stable error codes. Clients switch on `code`, never on message text. */
export const ErrorCode = z.enum(ERROR_CODES);

export const ErrorEnvelope = z.object({
  error: z.object({
    code: ErrorCode,
    message: z.string(),
    requestId: z.string(),
    details: z.record(z.string(), z.unknown()).optional(),
  }),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelope>;
