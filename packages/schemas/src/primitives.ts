import { z } from 'zod';

/**
 * Kenyan mobile number. Accepts 07…, 01…, 7…, 1…, +2547…, 2547… with spaces/dashes (C03) and
 * normalises to E.164 (+2547XXXXXXXX / +2541XXXXXXXX).
 */
export function normaliseKenyanPhone(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '').replace(/^\+/, '');
  let local: string;
  if (/^254[17]\d{8}$/.test(digits)) local = digits.slice(3);
  else if (/^0[17]\d{8}$/.test(digits)) local = digits.slice(1);
  else if (/^[17]\d{8}$/.test(digits)) local = digits;
  else return null;
  return `+254${local}`;
}

export const KenyanPhone = z
  .string()
  .transform((v, ctx) => {
    const n = normaliseKenyanPhone(v);
    if (!n) {
      ctx.addIssue({ code: 'custom', message: 'That doesn’t look like a Kenyan mobile number. It should start with 7 or 1.' });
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
