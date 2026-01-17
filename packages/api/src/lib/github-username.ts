/**
 * GitHub Username Service
 * Retrieves GitHub username for users authenticated via GitHub OAuth
 */

import { authjsAccounts, users } from '@database';
import { eq, and } from 'drizzle-orm';
import type { Database } from './db';
import { createLogger } from './logger';

interface GitHubUser {
  login: string;
  id: number;
  name: string | null;
  email: string | null;
  avatar_url: string;
}

/**
 * Get GitHub username for a user authenticated via Auth.js
 *
 * Flow:
 * 1. Query authjs_accounts for GitHub provider account
 * 2. Use access_token to call GitHub API /user endpoint
 * 3. Extract 'login' field (username)
 * 4. Cache result in users.github field for future use
 *
 * @param db Database instance
 * @param authjsUserId Auth.js user ID from users.authjs_user_id
 * @returns GitHub username (login) or null if not available/error
 */
export async function getGitHubUsername(
  db: Database,
  authjsUserId: string | null
): Promise<string | null> {
  const logger = createLogger({ operation: 'getGitHubUsername', authjsUserId });

  if (!authjsUserId) {
    logger.debug('No authjs_user_id provided');
    return null;
  }

  try {
    // First, check if username is already cached in users.github field
    const user = await db
      .select({ github: users.github, owner: users.owner })
      .from(users)
      .where(eq(users.authjs_user_id, authjsUserId))
      .get();

    if (user?.github) {
      logger.debug('GitHub username found in cache', { username: user.github });
      return user.github;
    }

    // Query authjs_accounts for GitHub provider account
    const account = await db
      .select({
        accessToken: authjsAccounts.access_token,
        providerAccountId: authjsAccounts.providerAccountId,
      })
      .from(authjsAccounts)
      .where(and(eq(authjsAccounts.userId, authjsUserId), eq(authjsAccounts.provider, 'github')))
      .get();

    if (!account) {
      logger.debug('No GitHub account found for user');
      return null;
    }

    if (!account.accessToken) {
      logger.warn('GitHub account found but no access_token available');
      return null;
    }

    // Call GitHub API to get user info
    logger.debug('Fetching GitHub user info from API');
    const response = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${account.accessToken}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Pixelflare-CDN',
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      logger.warn('GitHub API request failed', {
        status: response.status,
        statusText: response.statusText,
      });
      return null;
    }

    const githubUser: GitHubUser = await response.json();
    const username = githubUser.login;

    if (!username) {
      logger.warn('GitHub API response missing login field');
      return null;
    }

    logger.info('Successfully retrieved GitHub username', { username });

    // Cache the username in users.github field for future use (fire-and-forget)
    if (user?.owner) {
      db.update(users)
        .set({ github: username, updated_at: new Date().toISOString() })
        .where(eq(users.owner, user.owner))
        .run()
        .catch((error) => {
          logger.warn('Failed to cache GitHub username in database', { error });
        });
    }

    return username;
  } catch (error) {
    logger.error('Failed to get GitHub username', error);
    return null;
  }
}
