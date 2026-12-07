import type { Db } from '../lib/db';

/**
 * Past-due approval requests move to Super admins, via the shared SQL function
 * infrastructure/supabase/schema/functions/escalate_overdue_approvals.sql (the API calls the same function).
 * Never approves, executes or releases anything (D-5, D-6).
 */
export async function runApprovalEscalation(db: Db, now = new Date()): Promise<{ escalated: string[] }> {
  const res = await db.query<{ ref: string }>('select public.escalate_overdue_approvals($1) as ref', [now]);
  return { escalated: res.rows.map((r) => r.ref) };
}
