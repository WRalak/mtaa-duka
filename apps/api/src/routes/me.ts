import { withUserScope, type Db } from '@mtaani/db';
import { Router } from 'express';

function maskPhone(e164: string | null): string | null {
  return e164 ? `+254 ${e164.slice(4, 5)}•• ••• ${e164.slice(-3)}` : null;
}

export function meRouter(db: Db): Router {
  const r = Router();
  r.get('/', async (req, res) => {
    const a = req.auth!;
    // Read through RLS as the user, not with API privileges.
    const profile = await withUserScope(db, a.claims, async (tx) => {
      const p = await tx.query('select full_name, locale, phone_e164 from public.profiles where id = $1', [
        a.userId,
      ]);
      return p.rows[0] ?? null;
    });
    res.json({
      id: a.userId,
      roles: a.appRoles,
      staffRole: a.staffRole,
      aal: a.aal,
      profile: profile
        ? { fullName: profile.full_name, locale: profile.locale, phoneMasked: maskPhone(profile.phone_e164) }
        : null,
    });
  });
  return r;
}
