/**
 * Domain enums and types: the single list of allowed values. `@mtaani/validation` builds its Zod enums from
 * these arrays, so a value is added in exactly one place.
 */

/** PRD §4: the exact nine order states. */
export const ORDER_STATUSES = [
  'waiting_for_shops', 'awaiting_customer_approval', 'awaiting_payment', 'being_prepared', 'being_collected',
  'on_the_way', 'delivered', 'cancelled', 'under_review',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const REASON_CODES = [
  'customer_cancelled', 'no_shop_replied', 'all_items_unavailable', 'payment_timeout', 'payment_failed',
  'amount_mismatch', 'duplicate_payment', 'no_rider_found', 'shop_sold_out_after_payment', 'customer_unreachable',
  'unsafe_address', 'customer_refused', 'code_locked', 'risk_review', 'staff_cancelled',
] as const;
export type ReasonCode = (typeof REASON_CODES)[number];

export const NEXT_STEPS = ['retry_payment', 'order_again', 'wait_for_contact', 'refund_in_progress', 'contact_support', 'none'] as const;
export type NextStep = (typeof NEXT_STEPS)[number];

export const APP_ROLES = ['customer', 'shop_member', 'rider', 'staff'] as const;
export type AppRole = (typeof APP_ROLES)[number];

/** PRD §7 staff roles. */
export const STAFF_ROLES = ['super_admin', 'ops_manager', 'finance_manager', 'fraud_investigator', 'customer_support', 'verification'] as const;

/** Which app a person signed up in (drives the first role). */
export const CLIENT_APPS = ['customer', 'shop', 'rider'] as const;
export type ClientApp = (typeof CLIENT_APPS)[number];
export type StaffRole = (typeof STAFF_ROLES)[number];

/** Service area lifecycle (B-1, A-8). Only `active` areas take orders. */
export const SERVICE_AREA_STATUSES = ['draft', 'active', 'inactive'] as const;
export type ServiceAreaStatus = (typeof SERVICE_AREA_STATUSES)[number];

/** Account deletion lifecycle (B-14). */
export const DELETION_STATUSES = ['scheduled', 'cancelled', 'processing', 'completed', 'failed'] as const;
export type DeletionStatus = (typeof DELETION_STATUSES)[number];

export const MOBILE_PLATFORMS = ['android', 'ios'] as const;
export type MobilePlatform = (typeof MOBILE_PLATFORMS)[number];

export const RISK_LEVELS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

/** D-16: automatic holds need verified evidence of one of five conditions; `manual` is maker-checker. */
export const HOLD_TRIGGERS = [
  'payment_integrity_failure', 'account_compromise', 'payout_destination_compromise', 'coordinated_fraud',
  'legal_instruction', 'manual',
] as const;
export type HoldTrigger = (typeof HOLD_TRIGGERS)[number];

export const HOLD_STATUSES = ['held', 'release_requested', 'released', 'kept', 'converted_to_refund', 'converted_to_loss'] as const;
export type HoldStatus = (typeof HOLD_STATUSES)[number];

export const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'escalated', 'cancelled'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const APPROVAL_ACTIONS = [
  'refund.above_limit', 'hold.place', 'hold.release', 'hold.outcome', 'payout_destination.verify', 'float.topup',
  'case.decision', 'config.publish', 'ledger.adjustment', 'verification.reject', 'staff.role_change', 'account.restrict',
  'staff.mfa_reset', 'service_area.activate', 'service_area.change', 'app_release.change',
] as const;
export type ApprovalAction = (typeof APPROVAL_ACTIONS)[number];

/** D-17: payments run behind a flag; `production` needs legal and Safaricom sign-off. */
export const PAYMENTS_MODES = ['disabled', 'sandbox', 'production'] as const;
export type PaymentsMode = (typeof PAYMENTS_MODES)[number];

export const ERROR_CODES = [
  'VALIDATION_FAILED', 'UNAUTHENTICATED', 'MFA_REQUIRED', 'FORBIDDEN', 'NOT_FOUND', 'RATE_LIMITED', 'CONFLICT',
  'IDEMPOTENCY_KEY_REQUIRED', 'IDEMPOTENCY_KEY_REUSED', 'IDEMPOTENCY_IN_PROGRESS',
  'APPROVAL_REQUIRED', 'SELF_APPROVAL_FORBIDDEN', 'ROLE_NOT_ALLOWED', 'APPROVAL_NOT_PENDING',
  'PAYMENTS_DISABLED', 'FEATURE_DISABLED', 'SERVICE_UNAVAILABLE', 'INTERNAL',
  'PHONE_IN_USE', 'PHONE_UNCHANGED', 'ACTIVE_ORDERS', 'NOT_INVITED', 'ALREADY_STAFF', 'UPGRADE_REQUIRED',
  'DELETION_SCHEDULED', 'NO_DELETION_SCHEDULED', 'STAFF_ACCOUNT',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
