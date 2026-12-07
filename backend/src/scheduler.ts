import type { AppDeps } from './config/deps';
import { processDueDeletions } from './modules/accounts/accounts.service';
import { notifyWaitlist } from './modules/service-areas/service-areas.service';

/**
 * Scheduled tasks that need the API's own integrations (Supabase Auth admin, SMS), which the worker deliberately
 * does not hold. Safe with several API instances: each task claims rows with `for update skip locked`.
 *  - account deletions whose 30-day grace period has ended (B-14)
 *  - SMS to people waiting for Mtaani to open near them (C06)
 */
export function startScheduler(deps: AppDeps, intervalMinutes: number): () => void {
  if (intervalMinutes <= 0) return () => undefined;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const deletions = await processDueDeletions(deps);
      const waitlist = await notifyWaitlist(deps);
      if (deletions.completed || deletions.failed || waitlist.notified) deps.logger.info({ deletions, waitlist }, 'scheduled tasks');
    } catch (err) {
      deps.logger.error({ err: (err as Error).message }, 'scheduled tasks failed');
    } finally {
      running = false;
    }
  };
  const first = setTimeout(tick, 30_000);
  const timer = setInterval(tick, intervalMinutes * 60_000);
  first.unref();
  timer.unref();
  return () => { clearTimeout(first); clearInterval(timer); };
}
