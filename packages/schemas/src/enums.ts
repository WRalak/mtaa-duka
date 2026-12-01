import {
  APP_ROLES, APPROVAL_ACTIONS, APPROVAL_STATUSES, HOLD_STATUSES, HOLD_TRIGGERS, NEXT_STEPS, ORDER_STATUSES,
  PAYMENTS_MODES, REASON_CODES, RISK_LEVELS, STAFF_ROLES,
} from '@mtaani/types';
import { z } from 'zod';

/** Zod enums built from the single lists in @mtaani/types. */
export const OrderStatus = z.enum(ORDER_STATUSES);
export const ReasonCode = z.enum(REASON_CODES);
export const NextStep = z.enum(NEXT_STEPS);
export const AppRole = z.enum(APP_ROLES);
export const StaffRole = z.enum(STAFF_ROLES);
export const RiskLevel = z.enum(RISK_LEVELS);
export const HoldTrigger = z.enum(HOLD_TRIGGERS);
export const HoldStatus = z.enum(HOLD_STATUSES);
export const ApprovalStatus = z.enum(APPROVAL_STATUSES);
export const ApprovalAction = z.enum(APPROVAL_ACTIONS);
export const PaymentsMode = z.enum(PAYMENTS_MODES);

export type {
  AppRole as AppRoleT, ApprovalAction as ApprovalActionT, ApprovalStatus as ApprovalStatusT, HoldStatus as HoldStatusT,
  HoldTrigger as HoldTriggerT, NextStep as NextStepT, OrderStatus as OrderStatusT, PaymentsMode as PaymentsModeT,
  ReasonCode as ReasonCodeT, RiskLevel as RiskLevelT, StaffRole as StaffRoleT,
} from '@mtaani/types';
