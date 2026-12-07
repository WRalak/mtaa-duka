import { TIME_ZONE } from '@mtaani/constants';
/** Business time is East Africa Time (Africa/Nairobi, UTC+3, no daylight saving). */
export const EAT_TIME_ZONE = TIME_ZONE;

const timeFmt = new Intl.DateTimeFormat('en-KE', { timeZone: EAT_TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true });
const dayFmt = new Intl.DateTimeFormat('en-KE', { timeZone: EAT_TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' });
const ymdFmt = new Intl.DateTimeFormat('en-CA', { timeZone: EAT_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

/** "6:12 pm" in EAT. */
export function formatTimeEat(d: Date): string {
  return timeFmt.format(d).replace(/\s?([AP])M$/i, (_m, p: string) => ` ${p.toLowerCase()}m`).replace(/\u202f/g, ' ');
}

/** Calendar date (YYYY-MM-DD) in EAT — used for business days such as settlement batches. */
export function eatDate(d: Date): string {
  return ymdFmt.format(d);
}

/** "Today, 6:12 pm", "Yesterday, 9:02 pm" or "Sun 23 Nov, 6:48 pm" relative to `now`, in EAT. */
export function formatWhenEat(d: Date, now = new Date()): string {
  const day = eatDate(d);
  const today = eatDate(now);
  const yesterday = eatDate(new Date(now.getTime() - 86_400_000));
  const prefix = day === today ? 'Today' : day === yesterday ? 'Yesterday' : dayFmt.format(d).replace(',', '');
  return `${prefix}, ${formatTimeEat(d)}`;
}

const longDayFmt = new Intl.DateTimeFormat('en-GB', { timeZone: EAT_TIME_ZONE, day: 'numeric', month: 'long', year: 'numeric' });
/** "6 January 2027" in EAT — dates people act on (e.g. when an account will be deleted). */
export function formatDateEat(d: Date): string {
  return longDayFmt.format(d);
}
