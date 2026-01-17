/**
 * Usage Limits Configuration
 * Defines plan tiers and upload quotas
 */

export const USAGE_LIMITS = {
  // Allow 1% grace over limit to prevent edge case frustration
  GRACE_PERCENTAGE: 1,

  // Cache usage counts in KV for 5 minutes
  CACHE_TTL_SECONDS: 300,

  // KV key prefix for usage count cache
  CACHE_KEY_PREFIX: 'usage:count:',

  // Plan tier limits
  PLANS: {
    free: {
      MAX_IMAGES: 100,
      label: 'Free',
    },
    sponsor: {
      MAX_IMAGES: 1000,
      label: 'GitHub Sponsor',
    },
    starter: {
      MAX_IMAGES: 1000,
      label: 'Starter',
    },
    pro: {
      MAX_IMAGES: 25000,
      label: 'Pro',
    },
  },

  // GitHub Sponsors integration
  GITHUB_SPONSORS: {
    API_URL: 'https://github-sponsors-api.as93.net/lissy93',
    CACHE_KEY_PREFIX: 'sponsor:check:',
    CACHE_TTL_SECONDS: 3600, // 1 hour
  },
} as const;

export type PlanTier = 'free' | 'sponsor' | 'starter' | 'pro';

export type PlanLimits = {
  MAX_IMAGES: number;
  label: string;
};
