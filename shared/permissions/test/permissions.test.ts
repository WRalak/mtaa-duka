import { APPROVAL_ACTIONS, STAFF_ROLES } from '@mtaani/types';
import { describe, expect, it } from 'vitest';
import { CHECKER_ROLES, PAGE_PERMISSIONS, PERMISSIONS, can, deciderRoles, permissionsFor, roleInfo } from '../src';

describe('permissions', () => {
  it('only Super admins manage staff', () => {
    for (const r of STAFF_ROLES) expect(can(r, 'staff.manage')).toBe(r === 'super_admin');
    expect(can(null, 'staff.manage')).toBe(false);
  });
  it('every approval action has at least one checker role', () => {
    for (const a of APPROVAL_ACTIONS) expect(CHECKER_ROLES[a].length).toBeGreaterThan(0);
  });
  it('escalated requests go to Super admins only', () => {
    for (const a of APPROVAL_ACTIONS) expect(deciderRoles(a, 'escalated')).toEqual(['super_admin']);
  });
  it('every role named is a real staff role', () => {
    const all = [...Object.values(PERMISSIONS), ...Object.values(CHECKER_ROLES)].flat();
    for (const r of all) expect(STAFF_ROLES).toContain(r);
    for (const p of Object.values(PAGE_PERMISSIONS)) expect(Object.keys(PERMISSIONS)).toContain(p);
  });
  it('the A15 matrix covers every role', () => {
    expect(roleInfo.map((r) => r.role).sort()).toEqual([...STAFF_ROLES].sort());
    for (const r of STAFF_ROLES) expect(permissionsFor(r).every((p) => p.grant !== undefined)).toBe(true);
  });
});
