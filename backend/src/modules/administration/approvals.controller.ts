import { ApprovalDecisionBody, ApprovalListQuery } from '@mtaani/validation';
import type { RequestHandler } from 'express';
import { decodeCursor, toPage } from '../../common/utils/pagination';
import type { AppDeps } from '../../config/deps';
import { executors } from './approval-executors';
import { AppError } from '../../common/errors';
import { ApprovalDecisionError, decideApproval, getApproval, listApprovals, type ApprovalRow } from './approvals.service';

function view({ id: _id, cursorKey: _cursorKey, ...rest }: ApprovalRow & { cursorKey?: unknown }) {
  return rest;
}

/** A16 Approvals inbox. */
export function approvalsController(deps: AppDeps) {
  const { db } = deps;
  const list: RequestHandler = async (req, res) => {
    const q = ApprovalListQuery.parse(req.query);
    const a = req.auth!;
    const rows = await listApprovals(db, q.view, { userId: a.userId, staffRole: a.staffRole }, {
      limit: q.limit,
      action: q.action,
      after: decodeCursor(q.cursor, 2),
    });
    const page = toPage(rows, q.limit, (r) => r.cursorKey);
    res.json({ items: page.items.map(view), nextCursor: page.nextCursor });
  };
  const get: RequestHandler = async (req, res) => {
    const row = await getApproval(db, String(req.params.ref));
    if (!row) throw new AppError('NOT_FOUND');
    res.json(view(row));
  };
  const decide = (decision: 'approved' | 'rejected'): RequestHandler => async (req, res) => {
    const body = ApprovalDecisionBody.parse(req.body);
    const a = req.auth!;
    try {
      const run = (tx: Parameters<NonNullable<Parameters<typeof decideApproval>[6]>>[0], row: ApprovalRow) =>
        executors[row.action]?.(tx, row, { deps, decidedBy: a.userId, requestId: req.id }) ?? Promise.resolve();
      res.json(view(await decideApproval(db, String(req.params.ref), decision, { userId: a.userId, staffRole: a.staffRole }, body.note, req.id, run)));
    } catch (e) {
      if (e instanceof ApprovalDecisionError) throw new AppError(e.code);
      throw e;
    }
  };
  return { list, get, approve: decide('approved'), reject: decide('rejected') };
}
