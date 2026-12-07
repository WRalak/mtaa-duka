import { PAGE_PERMISSIONS, can } from '@mtaani/permissions';
import type { StaffRole } from '@mtaani/types';
import { opsNav, type NavGroup } from '@/components/nav';

/**
 * Which sidebar sections each staff role sees: pages listed in PAGE_PERMISSIONS (@mtaani/permissions, shared with
 * the API) need that permission; every other page stays visible and the API enforces what each role may do there.
 * A fuller page-visibility policy is open decision N-20.
 */
export function canSee(href: string, role: StaffRole | null): boolean {
  const permission = PAGE_PERMISSIONS[href];
  return !permission || can(role, permission);
}

export function navFor(role: StaffRole | null): NavGroup[] {
  return opsNav
    .map((g) => ({ ...g, items: g.items.filter((i) => canSee(i.href, role)) }))
    .filter((g) => g.items.length > 0);
}
