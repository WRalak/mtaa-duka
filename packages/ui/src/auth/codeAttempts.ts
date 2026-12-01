import * as SecureStore from 'expo-secure-store';

/** C04 / C43 / R24: after 3 wrong codes, wait 10 minutes. Supabase also rate-limits verification server-side. */
export const MAX_CODE_TRIES = 3;
export const LOCK_MS = 10 * 60 * 1000;
export const RESEND_SECONDS = 60;
const KEY = 'mtaani.code-lock';

interface LockState { phone: string; wrong: number; lockedUntil: number | null }

async function read(): Promise<LockState | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as LockState) : null;
  } catch {
    return null;
  }
}

export async function lockedUntil(phone: string, now = Date.now()): Promise<number | null> {
  const s = await read();
  return s?.phone === phone && s.lockedUntil && s.lockedUntil > now ? s.lockedUntil : null;
}

/** Records a wrong code; returns tries left (0 = locked for 10 minutes). */
export async function recordWrongCode(phone: string, now = Date.now()): Promise<{ triesLeft: number; lockedUntil: number | null }> {
  const s = await read();
  const prev = s?.phone === phone && !(s.lockedUntil && s.lockedUntil <= now) ? s.wrong : 0;
  const wrong = prev + 1;
  const until = wrong >= MAX_CODE_TRIES ? now + LOCK_MS : null;
  await SecureStore.setItemAsync(KEY, JSON.stringify({ phone, wrong: until ? 0 : wrong, lockedUntil: until } satisfies LockState));
  return { triesLeft: Math.max(0, MAX_CODE_TRIES - wrong), lockedUntil: until };
}

export async function clearWrongCodes(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
