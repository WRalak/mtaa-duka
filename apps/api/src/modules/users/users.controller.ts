import { maskPhone } from '@mtaani/utils';
import type { RequestHandler } from 'express';
import type { Db } from '../../lib/db';
import { findOwnProfile } from './users.repository';

export function usersController(db: Db) {
  const me: RequestHandler = async (req, res) => {
    const a = req.auth!;
    const profile = await findOwnProfile(db, a.claims, a.userId);
    res.json({
      id: a.userId, roles: a.appRoles, staffRole: a.staffRole, aal: a.aal,
      profile: profile ? { fullName: profile.full_name, locale: profile.locale, phoneMasked: maskPhone(profile.phone_e164) } : null,
    });
  };
  return { me };
}
