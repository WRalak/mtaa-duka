import { MfaResetBody, StaffInviteBody } from '@mtaani/validation';
import type { RequestHandler } from 'express';
import type { AppDeps } from '../../config/deps';
import { AppError } from '../../common/errors';
import * as svc from './staff.service';

export function staffController(deps: AppDeps) {
  const list: RequestHandler = async (_req, res) => { res.json({ items: await svc.listStaff(deps.db) }); };
  const invites: RequestHandler = async (_req, res) => { res.json({ items: await svc.listStaff(deps.db, 'invited') }); };
  const invite: RequestHandler = async (req, res) => {
    const out = await svc.inviteStaff(deps, req.auth!, StaffInviteBody.parse(req.body), req.id);
    if (out.status === 'approval_required') {
      const { id: _id, ...approval } = out.approval;
      res.status(202).json({ status: out.status, approval });
    } else res.status(201).json(out);
  };
  const revoke: RequestHandler = async (req, res) => { await svc.revokeInvite(deps, req.auth!, String(req.params.userId), req.id); res.status(204).end(); };
  const mfaReset: RequestHandler = async (req, res) => {
    const target = String(req.params.userId);
    if (target === req.auth!.userId) throw new AppError('FORBIDDEN', 'Ask another Super admin to reset your authenticator.');
    const { id: _id, ...approval } = await svc.requestMfaReset(deps, req.auth!, target, MfaResetBody.parse(req.body).reason, req.id);
    res.status(202).json({ status: 'approval_required', approval });
  };
  // Self-service
  const invitation: RequestHandler = async (req, res) => { res.json(await svc.myInvitation(deps, req.auth!)); };
  const activate: RequestHandler = async (req, res) => { res.json(await svc.activateSelf(deps, req.auth!, req.id)); };
  const security: RequestHandler = async (req, res) => { res.json(await svc.security(deps, req.auth!)); };
  const endSession: RequestHandler = async (req, res) => { res.json(await svc.endSession(deps, req.auth!, String(req.params.id), req.id)); };
  const signOutOthers: RequestHandler = async (req, res) => { res.json(await svc.endSession(deps, req.auth!, 'others', req.id)); };
  return { list, invites, invite, revoke, mfaReset, invitation, activate, security, endSession, signOutOthers };
}
