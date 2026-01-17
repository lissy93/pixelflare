/**
 * Sponsor Access Control
 * Manages plan tier enforcement for GitHub sponsors
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { users } from '@database';
import { eq } from 'drizzle-orm';
import { type PlanTier, type SubscriptionStatus, isSubscriptionActive } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import type { Database } from './db';
import { checkIsGitHubSponsor } from './github-sponsors';
import { getGitHubUsername } from './github-username';
import { createLogger } from './logger';

interface SponsorCheckResult {
  planTier: PlanTier;
  wasUpdated: boolean;
  isSponsor: boolean;
}

/**
 * Check and update sponsor status for a user
 *
 * Logic:
 * 1. Check if feature is enabled (GITHUB_SPONSORS_CHECK_ENABLED)
 * 2. Skip if user has active paid subscription
 * 3. Get GitHub username from Auth.js account
 * 4. Check if user is sponsor (with caching)
 * 5. Update plan_tier accordingly:
 *    - IS sponsor + plan='free' -> upgrade to 'sponsor'
 *    - NOT sponsor + plan='sponsor' -> downgrade to 'free'
 *    - Otherwise -> no change
 *
 * @param env Environment with config and KV
 * @param db Database instance
 * @param kv KV namespace for caching
 * @param owner User owner ID
 * @param authjsUserId Auth.js user ID (from users.authjs_user_id)
 * @returns Result with current plan tier and update status
 */
export async function checkAndUpdateSponsorStatus(
  env: Env,
  db: Database,
  kv: KVNamespace,
  owner: string,
  authjsUserId: string | null
): Promise<SponsorCheckResult> {
  const logger = createLogger({ operation: 'checkAndUpdateSponsorStatus', owner });

  // Early exit: Feature flag not enabled
  if (env.GITHUB_SPONSORS_CHECK_ENABLED !== 'true') {
    logger.debug('GitHub sponsors check disabled');
    // Get current plan without modification
    const user = await db
      .select({ plan_tier: users.plan_tier })
      .from(users)
      .where(eq(users.owner, owner))
      .get();

    return {
      planTier: (user?.plan_tier as PlanTier) || 'free',
      wasUpdated: false,
      isSponsor: false,
    };
  }

  try {
    // Get current user billing info
    const user = await db
      .select({
        plan_tier: users.plan_tier,
        subscription_status: users.subscription_status,
        authjs_user_id: users.authjs_user_id,
      })
      .from(users)
      .where(eq(users.owner, owner))
      .get();

    if (!user) {
      logger.warn('User not found');
      return { planTier: 'free', wasUpdated: false, isSponsor: false };
    }

    const currentPlan = (user.plan_tier as PlanTier) || 'free';

    // Early exit: User has active paid subscription (starter or pro)
    if (
      (currentPlan === 'starter' || currentPlan === 'pro') &&
      isSubscriptionActive(user.subscription_status as SubscriptionStatus | null)
    ) {
      logger.debug('User has active paid subscription, skipping sponsor check', {
        plan: currentPlan,
        status: user.subscription_status,
      });
      return { planTier: currentPlan, wasUpdated: false, isSponsor: false };
    }

    // Get GitHub username (use provided authjsUserId or from user record)
    const effectiveAuthjsUserId = authjsUserId || user.authjs_user_id;
    const githubUsername = await getGitHubUsername(db, effectiveAuthjsUserId);

    if (!githubUsername) {
      logger.debug('Could not determine GitHub username, cannot check sponsor status');

      // If we can't verify username, maintain current plan (fail-safe)
      // Don't downgrade sponsor users due to transient errors (expired token, API down, etc.)
      return { planTier: currentPlan, wasUpdated: false, isSponsor: false };
    }

    // Check sponsor status (with caching)
    const sponsorResult = await checkIsGitHubSponsor(env, kv, githubUsername);

    logger.debug('Sponsor status determined', {
      githubUsername,
      isSponsor: sponsorResult.isSponsor,
      checkedSuccessfully: sponsorResult.checkedSuccessfully,
      currentPlan,
    });

    // If check failed (API down), don't make any changes to avoid downgrading on transient errors
    if (!sponsorResult.checkedSuccessfully) {
      logger.warn('Sponsor check failed, maintaining current plan to avoid transient downgrades');
      return { planTier: currentPlan, wasUpdated: false, isSponsor: false };
    }

    // Determine if plan needs updating
    let newPlan: PlanTier | null = null;

    if (sponsorResult.isSponsor && currentPlan === 'free') {
      // Upgrade free user to sponsor plan
      newPlan = 'sponsor';
      logger.info('Upgrading user to sponsor plan', { githubUsername });
    } else if (
      sponsorResult.isSponsor &&
      (currentPlan === 'starter' || currentPlan === 'pro') &&
      !isSubscriptionActive(user.subscription_status as SubscriptionStatus | null)
    ) {
      // User is sponsor + has expired paid plan -> move to sponsor plan
      newPlan = 'sponsor';
      logger.info('Moving user from expired paid plan to sponsor plan', {
        githubUsername,
        previousPlan: currentPlan,
      });
    } else if (!sponsorResult.isSponsor && currentPlan === 'sponsor') {
      // Downgrade from sponsor plan (sponsorship canceled)
      newPlan = 'free';
      logger.info('Downgrading user from sponsor plan (no longer sponsor)', { githubUsername });
    }

    // Update plan if needed
    if (newPlan) {
      await updatePlanTier(db, owner, newPlan);
      return { planTier: newPlan, wasUpdated: true, isSponsor: sponsorResult.isSponsor };
    }

    return { planTier: currentPlan, wasUpdated: false, isSponsor: sponsorResult.isSponsor };
  } catch (error) {
    logger.error('Failed to check/update sponsor status', error);

    // On error, return current plan without updates (fail-safe)
    const user = await db
      .select({ plan_tier: users.plan_tier })
      .from(users)
      .where(eq(users.owner, owner))
      .get();

    return {
      planTier: (user?.plan_tier as PlanTier) || 'free',
      wasUpdated: false,
      isSponsor: false,
    };
  }
}

/**
 * Update user's plan tier in database
 */
async function updatePlanTier(db: Database, owner: string, planTier: PlanTier): Promise<void> {
  const logger = createLogger({ operation: 'updatePlanTier', owner, planTier });

  try {
    await db
      .update(users)
      .set({
        plan_tier: planTier,
        updated_at: new Date().toISOString(),
      })
      .where(eq(users.owner, owner))
      .run();

    logger.info('Plan tier updated successfully');
  } catch (error) {
    logger.error('Failed to update plan tier', error);
    throw error;
  }
}
