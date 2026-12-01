import type { AppRole, StaffRole } from '@mtaani/schemas';

export interface AuthContext {
  userId: string;
  appRoles: AppRole[];
  staffRole: StaffRole | null;
  aal: 'aal1' | 'aal2' | null;
  claims: Record<string, unknown>;
}

declare module 'express-serve-static-core' {
  interface Request {
    id: string;
    auth?: AuthContext;
  }
}
