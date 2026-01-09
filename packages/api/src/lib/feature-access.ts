import { isBillingEnabled, type PlanTier } from '@pixflare/config';

/**
 * Checks if a user can access premium features based on their plan tier and billing status.
 *
 * Premium features are available to all users when billing is not enabled (self-hosted).
 * When billing is enabled, only paid plans (starter, pro) can access premium features.
 *
 * @param planTier - The user's current plan tier ('free', 'starter', 'pro')
 * @param env - Environment variables containing billing configuration
 * @returns true if the user can access premium features, false otherwise
 */
export function canAccessPremiumFeature(
  planTier: PlanTier | string | null | undefined,
  env: { STRIPE_ENABLED?: string }
): boolean {
  // If billing is not enabled, allow all users to access premium features
  if (!isBillingEnabled(env)) {
    return true;
  }

  // If billing is enabled, only paid plans can access premium features
  return planTier !== 'free' && planTier !== null && planTier !== undefined;
}

/**
 * Returns a standardized error message for when a free user tries to access a premium feature.
 *
 * @param featureName - The name of the feature being accessed (e.g., "Custom domains", "S3 backups")
 * @returns Error message string
 */
export function getPremiumFeatureErrorMessage(featureName: string): string {
  return `${featureName} require a paid plan. Please upgrade to Starter or Pro to access this feature.`;
}
