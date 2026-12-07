/**
 * Kenyan mobile numbers. Accepts 07…, 01…, 7…, 1…, +2547…, 2547… with spaces or dashes (C03)
 * and returns E.164 (+2547XXXXXXXX / +2541XXXXXXXX), or null if it isn't a Kenyan mobile number.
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

/** Masked form used in shop/rider/staff views and logs: "+254 7•• ••• 678". */
export function maskPhone(e164: string | null | undefined): string | null {
  if (!e164) return null;
  const n = normaliseKenyanPhone(e164);
  if (!n) return null;
  return `+254 ${n.slice(4, 5)}•• ••• ${n.slice(-3)}`;
}

/** Display form: "+254 712 345 678". */
export function formatPhone(e164: string): string {
  const n = normaliseKenyanPhone(e164);
  if (!n) return e164;
  return `+254 ${n.slice(4, 7)} ${n.slice(7, 10)} ${n.slice(10)}`;
}
