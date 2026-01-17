/**
 * GitHub Sponsors Service
 * Checks if a GitHub user is an active sponsor with KV caching
 */

import type { KVNamespace } from '@cloudflare/workers-types';
import { USAGE_LIMITS } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { createLogger } from './logger';

interface GitHubSponsor {
  login: string;
  [key: string]: unknown; // API may include other fields
}

export interface SponsorCheckResult {
  isSponsor: boolean;
  checkedSuccessfully: boolean; // false if API error/timeout
}

/**
 * Check if a GitHub username is an active sponsor
 *
 * Implements caching strategy:
 * - Cache key: sponsor:check:{username}
 * - Cache TTL: 1 hour (3600 seconds)
 * - On cache miss: Fetch from GitHub Sponsors API
 * - On error: Return checkedSuccessfully=false to avoid downgrading on transient errors
 *
 * @param env Environment with KV bindings
 * @param kv KV namespace for caching
 * @param githubUsername GitHub username to check
 * @returns Object with sponsor status and whether check succeeded
 */
export async function checkIsGitHubSponsor(
  env: Env,
  kv: KVNamespace,
  githubUsername: string | null
): Promise<SponsorCheckResult> {
  const logger = createLogger({ operation: 'checkIsGitHubSponsor', githubUsername });

  if (!githubUsername) {
    logger.debug('No GitHub username provided');
    return { isSponsor: false, checkedSuccessfully: true };
  }

  // Sanitize username for use in cache key
  const sanitizedUsername = githubUsername.toLowerCase().trim();
  if (!sanitizedUsername || !/^[a-z0-9-]+$/i.test(sanitizedUsername)) {
    logger.warn('Invalid GitHub username format', { githubUsername });
    return { isSponsor: false, checkedSuccessfully: true };
  }

  const cacheKey = `${USAGE_LIMITS.GITHUB_SPONSORS.CACHE_KEY_PREFIX}${sanitizedUsername}`;

  try {
    // Try cache first
    const cached = await kv.get(cacheKey);
    if (cached !== null) {
      const isSponsor = cached === 'true';
      logger.debug('Sponsor status cache hit', { isSponsor });
      return { isSponsor, checkedSuccessfully: true };
    }

    logger.debug('Sponsor status cache miss, fetching from API');

    // Fetch sponsors list from API - returns null on error
    const sponsors = await getSponsorsList(env);

    // If API call failed, return check failure to avoid downgrading on transient errors
    if (sponsors === null) {
      logger.warn('Sponsor API check failed, maintaining current status');
      return { isSponsor: false, checkedSuccessfully: false };
    }

    // Check if username is in sponsors list
    const isSponsor = sponsors.some((sponsor) => sponsor.login.toLowerCase() === sanitizedUsername);

    logger.info('Sponsor status determined', { isSponsor, sponsorsCount: sponsors.length });

    // Cache the result (fire-and-forget for performance)
    kv.put(cacheKey, isSponsor ? 'true' : 'false', {
      expirationTtl: USAGE_LIMITS.GITHUB_SPONSORS.CACHE_TTL_SECONDS,
    }).catch((error) => {
      logger.warn('Failed to cache sponsor status', { error });
    });

    return { isSponsor, checkedSuccessfully: true };
  } catch (error) {
    logger.error('Failed to check sponsor status', error);
    // Don't downgrade on error - return check failure
    return { isSponsor: false, checkedSuccessfully: false };
  }
}

/**
 * Fetch list of GitHub sponsors from API
 *
 * @param env Environment with configuration
 * @returns Array of sponsor objects with login field, or null on error
 */
async function getSponsorsList(env: Env): Promise<GitHubSponsor[] | null> {
  const logger = createLogger({ operation: 'getSponsorsList' });

  const apiUrl = env.GITHUB_SPONSORS_API_URL || USAGE_LIMITS.GITHUB_SPONSORS.API_URL;

  try {
    logger.debug('Fetching sponsors from API', { apiUrl });

    const response = await fetch(apiUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Pixelflare-CDN',
      },
      // Set timeout to avoid hanging
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      logger.warn('GitHub Sponsors API request failed', {
        status: response.status,
        statusText: response.statusText,
      });
      return null;
    }

    const data = await response.json();

    // API returns array of sponsors
    if (!Array.isArray(data)) {
      logger.warn('GitHub Sponsors API returned non-array response', {
        type: typeof data,
      });
      return null;
    }

    // Validate that sponsors have 'login' field
    const sponsors = data.filter((item): item is GitHubSponsor => {
      return typeof item === 'object' && item !== null && typeof item.login === 'string';
    });

    logger.info('Successfully fetched sponsors list', { count: sponsors.length });

    return sponsors;
  } catch (error) {
    logger.error('Failed to fetch sponsors list', error);
    return null;
  }
}

/**
 * Invalidate cached sponsor status for a username
 * Useful for testing or manual cache invalidation
 *
 * @param kv KV namespace
 * @param githubUsername GitHub username
 */
export async function invalidateSponsorCache(
  kv: KVNamespace,
  githubUsername: string
): Promise<void> {
  const logger = createLogger({ operation: 'invalidateSponsorCache', githubUsername });

  const sanitizedUsername = githubUsername.toLowerCase().trim();
  const cacheKey = `${USAGE_LIMITS.GITHUB_SPONSORS.CACHE_KEY_PREFIX}${sanitizedUsername}`;

  try {
    await kv.delete(cacheKey);
    logger.info('Sponsor cache invalidated successfully');
  } catch (error) {
    logger.error('Failed to invalidate sponsor cache', error);
  }
}
