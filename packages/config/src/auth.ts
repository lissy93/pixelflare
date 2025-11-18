/**
 * Authentication Configuration
 */

/**
 * Default owner username when authentication is disabled
 * Used in no-auth mode when CF_ACCESS_AUD is not set or is "dev"
 */
export const DEFAULT_NO_AUTH_OWNER = 'admin';

/**
 * Supported authentication providers
 * These are the OAuth/SAML providers available through Cloudflare Access
 */
export const AUTH_PROVIDERS = {
  GITHUB: 'GitHub',
  GOOGLE: 'Google',
  MICROSOFT: 'Microsoft',
  OKTA: 'Okta',
  EMAIL_OTP: 'Email (One-Time PIN)',
} as const;

export type AuthProvider = keyof typeof AUTH_PROVIDERS;

/**
 * Authentication mode detection
 */
export const AUTH_MODES = {
  NO_AUTH: 'no-auth',
  MOCK: 'mock',
  CLOUDFLARE_ACCESS: 'cloudflare-access',
} as const;

export type AuthMode = (typeof AUTH_MODES)[keyof typeof AUTH_MODES];
