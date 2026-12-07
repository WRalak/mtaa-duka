import type { RequestHandler } from 'express';
import type { Db, Queryable } from '../../database/db';
import { recordAudit, type AuditRecord } from '../../modules/audit-logs/audit.repository';

export type AuditFn = (entry: Omit<AuditRecord, 'actorId' | 'actorKind' | 'actorRole' | 'ip' | 'userAgent' | 'requestId'>, q?: Queryable) => Promise<number>;

/**
 * Attaches `res.locals.audit(...)`: records an audit entry with the caller, IP, user agent and request ID filled in.
 * Pass the transaction as `q` so the audit row commits or rolls back with the change it describes.
 */
export function auditContext(db: Db): RequestHandler {
  return (req, res, next) => {
    const audit: AuditFn = (entry, q) =>
      recordAudit(q ?? db, {
        ...entry,
        actorId: req.auth?.userId ?? null,
        actorKind: req.auth?.staffRole ? 'staff' : req.auth ? 'user' : 'system',
        actorRole: req.auth?.staffRole ?? null,
        ip: req.ip ?? null,
        userAgent: req.header('user-agent') ?? null,
        requestId: req.id,
      });
    res.locals.audit = audit;
    next();
  };
}
