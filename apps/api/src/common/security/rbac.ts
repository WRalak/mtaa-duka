import { can, type Permission } from '@mtaani/permissions';
import type { StaffRole } from '@mtaani/types';
import type { RequestHandler } from 'express';
import { AppError } from '../errors';

/** Staff-only routes: staff role present AND multi-factor (AAL2) session, per decision D-14. */
export function requireStaff(roles?: readonly StaffRole[]): RequestHandler {
  return (req, _res, next) => {
    const a = req.auth;
    if (!a) return next(new AppError('UNAUTHENTICATED'));
    if (!a.staffRole || !a.appRoles.includes('staff')) return next(new AppError('FORBIDDEN'));
    if (a.aal !== 'aal2') return next(new AppError('MFA_REQUIRED'));
    if (roles && !roles.includes(a.staffRole)) return next(new AppError('FORBIDDEN'));
    next();
  };
}

/** Staff route that also needs a named permission from @mtaani/permissions. */
export function requirePermission(permission: Permission): RequestHandler {
  const staff = requireStaff();
  return (req, res, next) =>
    staff(req, res, (err?: unknown) => {
      if (err) return next(err);
      if (!can(req.auth!.staffRole, permission)) return next(new AppError('FORBIDDEN'));
      next();
    });
}
