import { ConsentBody, PhoneChangeCheckBody, RegisterBody, UpdateProfileBody } from '@mtaani/validation';
import type { RequestHandler } from 'express';
import type { AppDeps } from '../../config/deps';
import * as svc from './users.service';

export function usersController(deps: AppDeps) {
  const me: RequestHandler = async (req, res) => { res.json(await svc.me(deps, req.auth!)); };
  const register: RequestHandler = async (req, res) => { res.json(await svc.register(deps, req.auth!, RegisterBody.parse(req.body), req.ip ?? null, req.id)); };
  const update: RequestHandler = async (req, res) => { res.json(await svc.updateProfile(deps, req.auth!, UpdateProfileBody.parse(req.body))); };
  const consent: RequestHandler = async (req, res) => { await svc.addConsent(deps, req.auth!, ConsentBody.parse(req.body), req.ip ?? null); res.status(204).end(); };
  const phoneCheck: RequestHandler = async (req, res) => { res.json(await svc.checkPhoneChange(deps, req.auth!, PhoneChangeCheckBody.parse(req.body).newPhone)); };
  const phoneComplete: RequestHandler = async (req, res) => { res.json(await svc.completePhoneChange(deps, req.auth!, req.id)); };
  return { me, register, update, consent, phoneCheck, phoneComplete };
}
