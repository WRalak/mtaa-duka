import { z } from 'zod';

/** PRD §4: the exact nine order states. */
export const OrderStatus = z.enum([
  'waiting_for_shops',
  'awaiting_customer_approval',
  'awaiting_payment',
  'being_prepared',
  'being_collected',
  'on_the_way',
  'delivered',
  'cancelled',
  'under_review',
]);
export type OrderStatus = z.infer<typeof OrderStatus>;

/** Stable reason codes; every cancellation or failure stores one plus a next step. */
export const ReasonCode = z.enum([
  'customer_cancelled',
  'no_shop_replied',
  'all_items_unavailable',
  'payment_timeout',
  'payment_failed',
  'amount_mismatch',
  'duplicate_payment',
  'no_rider_found',
  'shop_sold_out_after_payment',
  'customer_unreachable',
  'unsafe_address',
  'customer_refused',
  'code_locked',
  'risk_review',
  'staff_cancelled',
]);
export type ReasonCode = z.infer<typeof ReasonCode>;

export const NextStep = z.enum([
  'retry_payment',
  'order_again',
  'wait_for_contact',
  'refund_in_progress',
  'contact_support',
  'none',
]);
export type NextStep = z.infer<typeof NextStep>;

export const AppRole = z.enum(['customer', 'shop_member', 'rider', 'staff']);
export type AppRole = z.infer<typeof AppRole>;

/** PRD §7 staff roles. */
export const StaffRole = z.enum([
  'super_admin',
  'ops_manager',
  'finance_manager',
  'fraud_investigator',
  'customer_support',
  'verification',
]);
export type StaffRole = z.infer<typeof StaffRole>;

export const RiskLevel = z.enum(['low', 'medium', 'high', 'critical']);
export type RiskLevel = z.infer<typeof RiskLevel>;

/**
 * Decision D-16: an automatic hold needs verified evidence of one of these five conditions.
 * `manual` = placed by an authorised person through maker-checker.
 */
export const HoldTrigger = z.enum([
  'payment_integrity_failure',
  'account_compromise',
  'payout_destination_compromise',
  'coordinated_fraud',
  'legal_instruction',
  'manual',
]);
export type HoldTrigger = z.infer<typeof HoldTrigger>;

export const HoldStatus = z.enum([
  'held',
  'release_requested',
  'released',
  'kept',
  'converted_to_refund',
  'converted_to_loss',
]);
export type HoldStatus = z.infer<typeof HoldStatus>;

export const ApprovalStatus = z.enum(['pending', 'approved', 'rejected', 'escalated', 'cancelled']);
export type ApprovalStatus = z.infer<typeof ApprovalStatus>;

export const ApprovalAction = z.enum([
  'refund.above_limit',
  'hold.place',
  'hold.release',
  'hold.outcome',
  'payout_destination.verify',
  'float.topup',
  'case.decision',
  'config.publish',
  'ledger.adjustment',
  'verification.reject',
  'staff.role_change',
  'account.restrict',
]);
export type ApprovalAction = z.infer<typeof ApprovalAction>;

/** Payments run behind a flag (D-17). `production` needs legal and Safaricom sign-off recorded in config. */
export const PaymentsMode = z.enum(['disabled', 'sandbox', 'production']);
export type PaymentsMode = z.infer<typeof PaymentsMode>;
