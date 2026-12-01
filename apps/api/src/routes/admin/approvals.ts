import { ApprovalDecisionError, decideApproval, getApproval, listApprovals, type Db } from '@mtaani/db';
import { ApprovalDecisionBody, ApprovalListQuery } from '@mtaani/schemas';
import { Router } from 'express';
import { AppError } from '../../lib/errors';
import { idempotent } from '../../middleware/idempotency';

/** A16 Approvals inbox. Creating requests happens inside each sensitive action (later slices). */
export function approvalsRouter(db: Db): Router {
  const r = Router();
  r.get('/', async (req, res) => {
    const q = ApprovalListQuery.parse(req.query);
    const a = req.auth!;
    const items = await listApprovals(db, q.view, { userId: a.userId, staffRole: a.staffRole }, q.limit);
    res.json({ items: q.action ? items.filter((i) => i.action === q.action) : items });
  });
  r.get('/:ref', async (req, res) => {
    const row = await getApproval(db, String(req.params.ref));
    if (!row) throw new AppError('NOT_FOUND');
    res.json(strip(row));
  });
  for (const [path, decision] of [
    ['approve', 'approved'],
    ['reject', 'rejected'],
  ] as const) {
    r.post(`/:ref/${path}`, idempotent(db), async (req, res) => {
      const body = ApprovalDecisionBody.parse(req.body);
      const a = req.auth!;
      try {
        const row = await decideApproval(
          db,
          String(req.params.ref),
          decision,
          { userId: a.userId, staffRole: a.staffRole },
          body.note,
          req.id,
        );
        res.json(strip(row));
      } catch (e) {
        if (e instanceof ApprovalDecisionError) throw new AppError(e.code);
        throw e;
      }
    });
  }
  return r;
}

function strip<T extends { id: string }>(row: T): Omit<T, 'id'> {
  const { id: _id, ...rest } = row;
  return rest;
}
