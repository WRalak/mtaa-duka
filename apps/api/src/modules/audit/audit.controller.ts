import { AuditQuery } from '@mtaani/schemas';
import type { RequestHandler } from 'express';
import type { Db } from '../../lib/db';
import type { AuditFn } from '../../middleware/audit';
import { queryAudit } from './audit.repository';

/** A18. Super admins and fraud investigators see every entry; other staff see their own actions only. */
export function auditController(db: Db) {
  const list: RequestHandler = async (req, res) => {
    const a = req.auth!;
    const q = AuditQuery.parse(req.query);
    const seesAll = a.staffRole === 'super_admin' || a.staffRole === 'fraud_investigator';
    const items = await queryAudit(db, { ...q, actor: seesAll ? q.actor : a.userId });
    // Reading the audit log is itself a sensitive view.
    await (res.locals.audit as AuditFn)({ action: 'audit.viewed', actionGroup: 'sensitive_views', after: { filters: q } });
    res.json({ items, nextCursor: items.length === q.limit ? items[items.length - 1]!.id : null });
  };
  return { list };
}
