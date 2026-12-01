import { escalateOverdue, type Db } from '@mtaani/db';

/** Past-due approval requests move to Super admins. Never approves, executes or releases anything. */
export async function runEscalateApprovals(db: Db, now = new Date()): Promise<{ escalated: string[] }> {
  return { escalated: await escalateOverdue(db, now) };
}
