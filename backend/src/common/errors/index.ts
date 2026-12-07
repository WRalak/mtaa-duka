import type { ErrorCode } from '@mtaani/types';

const statusByCode: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  MFA_REQUIRED: 403,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  RATE_LIMITED: 429,
  CONFLICT: 409,
  IDEMPOTENCY_KEY_REQUIRED: 400,
  IDEMPOTENCY_KEY_REUSED: 409,
  IDEMPOTENCY_IN_PROGRESS: 409,
  APPROVAL_REQUIRED: 409,
  SELF_APPROVAL_FORBIDDEN: 403,
  ROLE_NOT_ALLOWED: 403,
  APPROVAL_NOT_PENDING: 409,
  PAYMENTS_DISABLED: 503,
  FEATURE_DISABLED: 503,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL: 500,
  PHONE_IN_USE: 409,
  PHONE_UNCHANGED: 409,
  ACTIVE_ORDERS: 409,
  NOT_INVITED: 403,
  ALREADY_STAFF: 409,
  UPGRADE_REQUIRED: 426,
  DELETION_SCHEDULED: 409,
  NO_DELETION_SCHEDULED: 409,
  STAFF_ACCOUNT: 403,
};

/** Plain-language default messages. Clients rely on `code`; messages may be shown to staff. */
const defaultMessage: Partial<Record<ErrorCode, string>> = {
  UNAUTHENTICATED: 'Please sign in again.',
  MFA_REQUIRED: 'Enter your authenticator code to continue.',
  FORBIDDEN: 'You don’t have permission to do this.',
  NOT_FOUND: 'We couldn’t find that.',
  RATE_LIMITED: 'Too many attempts. Please wait a moment and try again.',
  SELF_APPROVAL_FORBIDDEN: 'You can’t approve a request you made. Another authorised person must decide.',
  ROLE_NOT_ALLOWED: 'Your role can’t decide this request.',
  APPROVAL_NOT_PENDING: 'This request has already been decided.',
  INTERNAL: 'Something went wrong on our side. Please try again.',
  UPGRADE_REQUIRED: 'Please update the app to keep using Mtaani.',
  PHONE_IN_USE: 'That number already has a Mtaani account. Use another number or contact support.',
  PHONE_UNCHANGED: 'That is already your number.',
  ACTIVE_ORDERS: 'You can change your number once your current order is finished.',
  NOT_INVITED: 'This account has no pending staff invitation.',
  ALREADY_STAFF: 'This email already belongs to a staff member.',
  DELETION_SCHEDULED: 'Your account is already set to be deleted.',
  NO_DELETION_SCHEDULED: 'Your account isn’t set to be deleted.',
  STAFF_ACCOUNT: 'Staff accounts are closed by a Super admin, not from the app.',
};

export class AppError extends Error {
  readonly status: number;
  constructor(
    readonly code: ErrorCode,
    message?: string,
    readonly details?: Record<string, unknown>,
  ) {
    super(message ?? defaultMessage[code] ?? code);
    this.status = statusByCode[code];
  }
}
