import { queryAudit, recordAudit, type Db } from '@mtaani/db';
import { AuditQuery } from '@mtaani/schemas';
import { Router } from 'express';

/** A18 Audit log. Super admins and fraud investigators see everything; other staff see their own actions. */
export function auditRouter(db: Db): Router {
  const r = Router();
  r.get('/', async (req, res) => {
    const a = req.auth!;
    const q = AuditQuery.parse(req.query);
    const seesAll = a.staffRole === 'super_admin' || a.staffRole === 'fraud_investigator';
    const items = await queryAudit(db, { ...q, actor: seesAll ? q.actor : a.userId });
    // Reading the audit log is itself a sensitive view.
    await recordAudit(db, {
      actorId: a.userId,
      actorKind: 'staff',
      actorRole: a.staffRole,
      action: 'audit.viewed',
      actionGroup: 'sensitive_views',
      after: { filters: q },
      requestId: req.id,
      ip: req.ip ?? null,
    });
    res.json({ items, nextCursor: items.length === q.limit ? items[items.length - 1]!.id : null });
  });
  return r;
}
