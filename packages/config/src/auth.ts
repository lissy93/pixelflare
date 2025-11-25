/**
 * Authentication Configuration
 */

/**
 * Default owner username when authentication is disabled
 * Used in no-auth mode when CF_ACCESS_AUD is not set or is "dev"
 */
export const DEFAULT_NO_AUTH_OWNER = 'admin';

/**
 * Owner username constraints
 * Used when normalizing usernames from authentication providers
 */
export const MAX_OWNER_USERNAME_LENGTH = 24; // Maximum length for owner username
export const OWNER_USERNAME_HASH_LENGTH = 8; // Length of hash suffix when deduplicating usernames
export const OWNER_USERNAME_PREFIX_LENGTH = 16; // Length of username prefix before adding hash
