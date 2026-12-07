import { normaliseKenyanPhone } from '@mtaani/shared-utils';
import { z } from 'zod';

export { normaliseKenyanPhone };

export const KenyanPhone = z.string().transform((v, ctx) => {
  const n = normaliseKenyanPhone(v);
  if (!n) {
    ctx.addIssue({
      code: 'custom',
      message: 'That doesn’t look like a Kenyan mobile number. It should start with 7 or 1.',
    });
    return z.NEVER;
  }
  return n;
});

/** Money is whole Kenyan shillings as an integer. Never a float. */
export const Ksh = z.number().int().nonnegative();
export const SignedKsh = z.number().int();

export const Uuid = z.uuid();

export const Pagination = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
