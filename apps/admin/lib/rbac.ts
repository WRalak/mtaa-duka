import type { StaffRole } from '@mtaani/types';
import { opsNav, type NavGroup } from '@/components/nav';

/**
 * Which sidebar sections each staff role sees. From the A15 permission matrix, only "Manage staff & roles"
 * is clearly limited (Super admin). Every other page stays visible and the API enforces what each role may do.
 * A fuller page-visibility policy is open decision N-20.
 */
const restricted: Record<string, readonly StaffRole[]> = {
  '/staff': ['super_admin'],
  '/roles': ['super_admin'],
};

export function canSee(href: string, role: StaffRole | null): boolean {
  const allowed = restricted[href];
  return !allowed || (role !== null && allowed.includes(role));
}

export function navFor(role: StaffRole | null): NavGroup[] {
  return opsNav
    .map((g) => ({ ...g, items: g.items.filter((i) => canSee(i.href, role)) }))
    .filter((g) => g.items.length > 0);
}
