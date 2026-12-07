import { describe, expect, it } from 'vitest';
import { checkDecision } from '../approvals.policy';

const req = { action: 'float.topup' as const, status: 'pending' as const, requestedBy: 'amina' };

describe('maker-checker (D-6)', () => {
  it('the requester can never decide their own request, whatever their role', () => {
    expect(checkDecision(req, { userId: 'amina', staffRole: 'finance_manager' })).toEqual({
      ok: false,
      code: 'SELF_APPROVAL_FORBIDDEN',
    });
    expect(
      checkDecision({ ...req, action: 'staff.role_change' }, { userId: 'amina', staffRole: 'super_admin' })
        .ok,
    ).toBe(false);
  });
  it('a separate finance approver can approve a float top-up', () => {
    expect(checkDecision(req, { userId: 'daniel', staffRole: 'finance_manager' })).toEqual({ ok: true });
  });
  it('other roles cannot', () => {
    expect(checkDecision(req, { userId: 'njeri', staffRole: 'ops_manager' })).toEqual({
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
    });
    expect(checkDecision(req, { userId: 'x', staffRole: null })).toEqual({
      ok: false,
      code: 'ROLE_NOT_ALLOWED',
    });
  });
  it('escalated requests go to super admins only', () => {
    const esc = { ...req, status: 'escalated' as const };
    expect(checkDecision(esc, { userId: 'daniel', staffRole: 'finance_manager' }).ok).toBe(false);
    expect(checkDecision(esc, { userId: 'sa', staffRole: 'super_admin' }).ok).toBe(true);
  });
  it('decided requests cannot be decided again', () => {
    expect(
      checkDecision({ ...req, status: 'approved' }, { userId: 'd', staffRole: 'finance_manager' }),
    ).toEqual({ ok: false, code: 'APPROVAL_NOT_PENDING' });
  });
});
