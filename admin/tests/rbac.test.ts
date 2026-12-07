import { describe, expect, it } from 'vitest';
import { canSee, navFor } from '@/permissions/rbac';

describe('role-filtered navigation', () => {
  it('only Super admins see Staff and Roles', () => {
    expect(canSee('/staff', 'super_admin')).toBe(true);
    expect(canSee('/staff', 'finance_manager')).toBe(false);
    expect(canSee('/roles', null)).toBe(false);
  });
  it('keeps the rest of the approved sidebar', () => {
    const hrefs = navFor('customer_support').flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toContain('/approvals');
    expect(hrefs).not.toContain('/staff');
    expect(navFor('super_admin').flatMap((g) => g.items)).toHaveLength(26);
  });
});
