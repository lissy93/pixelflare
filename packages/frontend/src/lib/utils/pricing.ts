/**
 * Pricing plan availability utilities
 */

export interface PlanAvailability {
  free: boolean;
  starter: boolean;
  pro: boolean;
  selfHosted: boolean;
}

/**
 * Common availability patterns for features across pricing tiers
 */
export const PLAN_AVAILABILITY = {
  /** Available on all plans */
  ALL: { free: true, starter: true, pro: true, selfHosted: true },
  /** Available on paid plans only (Starter, Pro, Self-hosted) */
  PAID: { free: false, starter: true, pro: true, selfHosted: true },
  /** Available on Pro plan only */
  PRO_ONLY: { free: false, starter: false, pro: true, selfHosted: false },
  /** Available on Starter and above */
  STARTER_PLUS: { free: false, starter: true, pro: true, selfHosted: true },
} as const;
