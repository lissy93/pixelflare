/**
 * Billing Configuration
 * Defines subscription plans, pricing, and Stripe integration config
 */

export const BILLING = {
  // Stripe product/price IDs
  STRIPE: {
    // Pinned Stripe API version, bump alongside the stripe package
    API_VERSION: '2026-11-18.endive',

    // Real Stripe Price IDs (not lookup keys)
    PRICES: {
      STARTER_MONTHLY: 'price_1Sg72uGhjQljVLzv8lLWAKEN',
      STARTER_ANNUAL: 'price_1Sg72uGhjQljVLzvPE7LwaYY',
      PRO_MONTHLY: 'price_1Sg7IBGhjQljVLzvCKXPu3Kw',
      PRO_ANNUAL: 'price_1Sg7IBGhjQljVLzvNMoWzH67',
    },
  },

  // Plan definitions with limits and pricing
  PLANS: {
    free: {
      name: 'Free',
      MAX_IMAGES: 100,
      price_monthly_usd: 0,
      price_annual_usd: 0,
      features: ['100 images', 'Basic image variants', 'CDN delivery', 'Community support'],
    },
    sponsor: {
      name: 'GitHub Sponsor',
      MAX_IMAGES: 1000,
      price_monthly_usd: 0,
      price_annual_usd: 0,
      features: [
        '1,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Email support',
        'Advanced analytics',
        'Granted as GitHub Sponsor benefit',
      ],
    },
    starter: {
      name: 'Starter',
      MAX_IMAGES: 1000,
      price_monthly_usd: 5,
      price_annual_usd: 50,
      stripe_price_monthly: 'price_1Sg72uGhjQljVLzv8lLWAKEN',
      stripe_price_annual: 'price_1Sg72uGhjQljVLzvPE7LwaYY',
      features: [
        '1,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Email support',
        'Advanced analytics',
      ],
    },
    pro: {
      name: 'Pro',
      MAX_IMAGES: 25000,
      price_monthly_usd: 25,
      price_annual_usd: 250,
      stripe_price_monthly: 'price_1Sg7IBGhjQljVLzvCKXPu3Kw',
      stripe_price_annual: 'price_1Sg7IBGhjQljVLzvNMoWzH67',
      features: [
        '25,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Priority support',
        'Advanced analytics',
      ],
    },
  },

  // Subscription statuses from Stripe
  SUBSCRIPTION_STATUS: {
    ACTIVE: 'active',
    PAST_DUE: 'past_due',
    CANCELED: 'canceled',
    INCOMPLETE: 'incomplete',
    INCOMPLETE_EXPIRED: 'incomplete_expired',
    TRIALING: 'trialing',
    UNPAID: 'unpaid',
  } as const,

  // Webhook events we handle
  WEBHOOK_EVENTS: {
    SUBSCRIPTION_CREATED: 'customer.subscription.created',
    SUBSCRIPTION_UPDATED: 'customer.subscription.updated',
    SUBSCRIPTION_DELETED: 'customer.subscription.deleted',
    PAYMENT_FAILED: 'invoice.payment_failed',
    PAYMENT_SUCCEEDED: 'invoice.payment_succeeded',
  } as const,

  // Checkout session config
  CHECKOUT: {
    SUCCESS_PATH: '/app/settings/usage?success=true',
    CANCEL_PATH: '/app/settings/usage?canceled=true',
  },
} as const;

export type BillingCycle = 'monthly' | 'annual';
export type SubscriptionStatus =
  (typeof BILLING.SUBSCRIPTION_STATUS)[keyof typeof BILLING.SUBSCRIPTION_STATUS];

export interface PlanConfig {
  name: string;
  MAX_IMAGES: number;
  price_monthly_usd: number;
  price_annual_usd: number;
  stripe_price_monthly?: string;
  stripe_price_annual?: string;
  features: readonly string[];
}

/**
 * Check if billing is enabled for this instance
 */
export function isBillingEnabled(env: { STRIPE_ENABLED?: string }): boolean {
  return env.STRIPE_ENABLED === 'true';
}

import type { PlanTier } from './usage-limits.js';

/**
 * Get plan configuration
 */
export function getPlanConfig(planTier: PlanTier): PlanConfig {
  // eslint-disable-next-line security/detect-object-injection
  return BILLING.PLANS[planTier];
}

/**
 * Get Stripe price ID for a plan and billing cycle
 */
export function getStripePriceId(
  planTier: PlanTier,
  billingCycle: BillingCycle
): string | undefined {
  const plan = getPlanConfig(planTier);
  return billingCycle === 'monthly' ? plan.stripe_price_monthly : plan.stripe_price_annual;
}

/**
 * Get plan tier from Stripe price ID (reverse lookup)
 * Returns null if price ID is not recognized
 */
export function getPlanTierFromPriceId(
  priceId: string
): { tier: PlanTier; cycle: BillingCycle } | null {
  // Check all plans for matching price IDs
  for (const [tier, config] of Object.entries(BILLING.PLANS)) {
    if ('stripe_price_monthly' in config && config.stripe_price_monthly === priceId) {
      return { tier: tier as PlanTier, cycle: 'monthly' };
    }
    if ('stripe_price_annual' in config && config.stripe_price_annual === priceId) {
      return { tier: tier as PlanTier, cycle: 'annual' };
    }
  }
  return null;
}

/**
 * Check if subscription status is considered active (allows usage)
 */
export function isSubscriptionActive(status: SubscriptionStatus | null): boolean {
  if (!status) return false;
  return (
    status === BILLING.SUBSCRIPTION_STATUS.ACTIVE || status === BILLING.SUBSCRIPTION_STATUS.TRIALING
  );
}

/**
 * Check if user is in grace period after downgrade/cancellation
 */
export function isInGracePeriod(subscriptionCurrentPeriodEnd: string | null): boolean {
  if (!subscriptionCurrentPeriodEnd) return false;
  const periodEnd = new Date(subscriptionCurrentPeriodEnd);
  return periodEnd > new Date();
}
