/**
 * Encryption configuration and constants
 * Controls image encryption at rest with user-managed master keys
 */

/**
 * Encryption algorithm configuration
 */

/** Encryption algorithm used for both TMK and CEK wrapping and image content encryption */
export const ENCRYPTION_ALGORITHM = 'AES-GCM' as const;

/** Key length in bytes for TMK and CEK (256-bit) */
export const KEY_LENGTH_BYTES = 32;

/** Initialization vector length in bytes for AES-GCM (96-bit/12-byte is standard) */
export const IV_LENGTH_BYTES = 12;

/** Authentication tag length in bytes for AES-GCM */
export const TAG_LENGTH_BYTES = 16;

/**
 * TMK (Tenant Master Key) configuration
 */

/** KV namespace key prefix for wrapped TMKs: tmk:{owner}:v{version} */
export const TMK_KV_PREFIX = 'tmk' as const;

/** Default TMK version for new users */
export const DEFAULT_TMK_VERSION = 1;

/** Maximum TMK version allowed (prevents runaway rotation) */
export const MAX_TMK_VERSION = 1000;

/** KV expiration for TMKs (never expire, set to undefined) */
export const TMK_KV_EXPIRATION_SECONDS = undefined;

/**
 * Access token configuration (HMAC-based, not JWT)
 */

/** Default access token lifetime in seconds (1 hour) */
export const DEFAULT_ACCESS_TOKEN_EXPIRY_SECONDS = 3600;

/** Minimum access token lifetime in seconds (5 minutes) */
export const MIN_ACCESS_TOKEN_EXPIRY_SECONDS = 300;

/** Maximum access token lifetime in seconds (7 days) */
export const MAX_ACCESS_TOKEN_EXPIRY_SECONDS = 7 * 24 * 3600;

/** Access token HMAC algorithm */
export const ACCESS_TOKEN_ALGORITHM = 'HMAC' as const;

/** Access token separator for components (imageId|variant|expiresAt|kver) */
export const ACCESS_TOKEN_SEPARATOR = '|' as const;

/**
 * Key bundle export configuration (for offline decryption)
 */

/** Key derivation function for bundle encryption */
export const BUNDLE_KDF = 'PBKDF2' as const;

/** KDF iterations for PBKDF2 (100,000 is OWASP minimum for 2023) */
export const BUNDLE_KDF_ITERATIONS = 100000;

/** KDF hash algorithm for PBKDF2 */
export const BUNDLE_KDF_HASH = 'SHA-256' as const;

/** Salt length for bundle KDF in bytes */
export const BUNDLE_SALT_LENGTH_BYTES = 16;

/**
 * Encryption metadata version
 */

/** Current metadata schema version */
export const ENCRYPTION_METADATA_VERSION = 1;

/**
 * Rate limiting for encryption operations
 */

/** Max TMK rotations per user per hour */
export const MAX_TMK_ROTATIONS_PER_HOUR = 5;

/** Max bundle exports per user per hour */
export const MAX_BUNDLE_EXPORTS_PER_HOUR = 10;

/** Max access token generations per image per minute */
export const MAX_TOKEN_GENERATIONS_PER_IMAGE_PER_MINUTE = 20;

/**
 * Crypto event types for audit logging
 */

export const CRYPTO_EVENT_TYPES = {
  TMK_CREATE: 'tmk_create',
  TMK_ROTATE: 'tmk_rotate',
  IMG_ENCRYPT: 'img_encrypt',
  BUNDLE_EXPORT: 'bundle_export',
  TOKEN_GENERATE: 'token_generate',
} as const;

export type CryptoEventType = (typeof CRYPTO_EVENT_TYPES)[keyof typeof CRYPTO_EVENT_TYPES];

/**
 * Helper functions
 */

/** Build TMK KV key from owner and version */
export function buildTMKKey(owner: string, version: number): string {
  return `${TMK_KV_PREFIX}:${owner}:v${version}`;
}

/** Parse TMK KV key into components */
export function parseTMKKey(key: string): { owner: string; version: number } | null {
  const parts = key.split(':');
  if (parts.length !== 3 || parts[0] !== TMK_KV_PREFIX) {
    return null;
  }
  const version = parseInt(parts[2].substring(1), 10);
  if (isNaN(version)) {
    return null;
  }
  return { owner: parts[1], version };
}
