import { can } from '@mtaani/permissions';
import { AuditQuery } from '@mtaani/validation';
import type { RequestHandler } from 'express';
import type { Db } from '../../database/db';
import type { AuditFn } from '../../common/middleware/audit';
import { queryAudit } from './audit.repository';

/** A18. Super admins and fraud investigators see every entry; other staff see their own actions only. */
export function auditController(db: Db) {
  const list: RequestHandler = async (req, res) => {
    const a = req.auth!;
    const q = AuditQuery.parse(req.query);
    const seesAll = can(a.staffRole, 'audit.view_all');
    const items = await queryAudit(db, { ...q, actor: seesAll ? q.actor : a.userId });
    // Reading the audit log is itself a sensitive view.
    await (res.locals.audit as AuditFn)({ action: 'audit.viewed', actionGroup: 'sensitive_views', after: { filters: q } });
    res.json({ items, nextCursor: items.length === q.limit ? items[items.length - 1]!.id : null });
  };
  return { list };
}
