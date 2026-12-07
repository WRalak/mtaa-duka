import type { StaffRole } from '@mtaani/types';

/** Permission matrix from A15 (working policy; confirm under B-11). '2nd' = needs a second approver. */
export type Grant = 'yes' | 'no' | '2nd' | 'masked' | 'ticket' | 'with-finance';
const R = ['super_admin', 'ops_manager', 'customer_support', 'finance_manager', 'fraud_investigator', 'verification'] as const;
const rows: [string, Grant[]][] = [
  ['View orders & deliveries', ['yes', 'yes', 'yes', 'yes', 'yes', 'no']],
  ['See full phone numbers', ['yes', 'yes', 'ticket', 'no', 'yes', 'yes']],
  ['Refund up to KSh 2,000', ['yes', 'yes', 'yes', 'yes', 'no', 'no']],
  ['Refund above KSh 2,000', ['2nd', '2nd', 'no', '2nd', 'no', 'no']],
  ['Approve shop / rider verification', ['yes', 'no', 'no', 'no', 'no', 'yes']],
  ['Freeze account / hold payouts', ['2nd', 'no', 'no', 'no', '2nd', 'no']],
  ['Edit commission & fees', ['with-finance', 'no', 'no', 'yes', 'no', 'no']],
  ['Place a settlement on hold', ['2nd', 'no', 'no', '2nd', '2nd', 'no']],
  ['Run / retry settlements', ['yes', 'no', 'no', 'yes', 'no', 'no']],
  ['Manage staff & roles', ['yes', 'no', 'no', 'no', 'no', 'no']],
  ['Export data', ['yes', 'masked', 'no', 'yes', 'masked', 'no']],
];

export function permissionsFor(role: StaffRole): { action: string; grant: Grant }[] {
  const i = R.indexOf(role);
  return rows.map(([action, g]) => ({ action, grant: g[i]! }));
}

export const roleInfo: { role: StaffRole; label: string; description: string }[] = [
  { role: 'super_admin', label: 'Super admin', description: 'Overall control, staff access and important platform settings.' },
  { role: 'ops_manager', label: 'Operations manager', description: 'Daily orders, shops, riders, service areas and delivery performance.' },
  { role: 'finance_manager', label: 'Finance manager', description: 'Payments, commissions, refunds, settlements and financial checks.' },
  { role: 'fraud_investigator', label: 'Fraud & risk investigator', description: 'Review suspicious activity, gather evidence and document outcomes.' },
  { role: 'customer_support', label: 'Customer support', description: 'Handle customer, shop and rider questions and complaints.' },
  { role: 'verification', label: 'Shop / rider verification', description: 'Review onboarding information and approve eligible participants.' },
];

export const roleLabel = (r: StaffRole) => roleInfo.find((x) => x.role === r)?.label ?? r;
