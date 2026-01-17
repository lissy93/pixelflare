/**
 * Billing utilities for frontend
 */

import { getSubscription, getBillingPlans } from '$lib/api/client';
import { logger } from '$lib/utils/logger';

export interface PremiumFeatureAccess {
  canAccess: boolean;
  planTier: string;
  billingEnabled: boolean;
}

/**
 * Checks if the current user can access premium features.
 * Premium features are available to all users when billing is disabled.
 * When billing is enabled, only paid plans (starter, pro) and GitHub sponsors can access premium features.
 */
export async function checkPremiumFeatureAccess(): Promise<PremiumFeatureAccess> {
  try {
    const [subscription, plans] = await Promise.all([getSubscription(), getBillingPlans()]);

    const billingEnabled = plans.length > 0;
    const planTier = subscription.plan_tier || 'free';
    // Users with any non-free plan (starter, pro, sponsor) can access premium features
    const canAccess = !billingEnabled || planTier !== 'free';

    return {
      canAccess,
      planTier,
      billingEnabled,
    };
  } catch (err) {
    // If we can't determine, default to allowing access
    // The API will enforce restrictions if needed
    logger.warn('Failed to check premium feature access, defaulting to allow', {
      error: err,
    });
    return {
      canAccess: true,
      planTier: 'unknown',
      billingEnabled: false,
    };
  }
}
