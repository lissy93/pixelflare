/**
 * Custom Domains Configuration
 * For Cloudflare for SaaS custom hostname management
 * Allows users to serve images from their own subdomains
 */

// Subdomain validation regex (RFC 1123 - allows alphanumeric and hyphens, no underscores)
// Must start/end with alphanumeric, 1-253 chars total, labels max 63 chars
// Note: Input is length-checked and depth-limited before reaching this regex (see validation.ts)
/* eslint-disable security/detect-unsafe-regex */
export const SUBDOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
/* eslint-enable security/detect-unsafe-regex */

// Maximum hostname length (RFC 1035)
export const MAX_HOSTNAME_LENGTH = 253;

// Minimum hostname length (e.g., a.b)
export const MIN_HOSTNAME_LENGTH = 3;

// Maximum label length (part between dots)
export const MAX_LABEL_LENGTH = 63;

// Verification polling interval (30 seconds)
export const VERIFICATION_POLL_INTERVAL_MS = 30_000;

// Maximum verification retries before giving up
export const VERIFICATION_MAX_RETRIES = 40; // 40 * 30s = 20 minutes

// Verification timeout (time before considering it failed)
export const VERIFICATION_TIMEOUT_MS = 1_200_000; // 20 minutes

// KV cache TTL for hostname -> owner mapping (1 hour)
export const HOSTNAME_CACHE_TTL_SECONDS = 3600;

// KV cache key prefix
export const HOSTNAME_CACHE_KEY_PREFIX = 'custom_domain:';

// Maximum custom domains per instance (Cloudflare Enterprise includes first 100 free)
// Set to 99 to stay safely within free tier and prevent unexpected billing
export const MAX_CUSTOM_DOMAINS = 99;

// Default SSL mode for custom hostnames
export const DEFAULT_SSL_MODE = 'flexible' as const;

// SSL validation methods supported by Cloudflare for SaaS
export const VERIFICATION_METHODS = ['txt', 'http'] as const;

// Forbidden subdomains (reserved/system)
export const FORBIDDEN_SUBDOMAINS: readonly string[] = [
  'www',
  'mail',
  'smtp',
  'pop',
  'pop3',
  'imap',
  'ftp',
  'localhost',
  'admin',
  'root',
  'api',
  'cdn',
  'app',
  'web',
  'static',
  'assets',
  'img',
  'image',
  'images',
  'cloudflare',
  'cloudflare-dns',
  'wpad',
  'autodiscover',
];

// Error messages
export const ERROR_MESSAGES = {
  INVALID_FORMAT: 'Hostname must be a valid subdomain (e.g., cdn.example.com)',
  APEX_NOT_SUPPORTED:
    'Root/apex domains are not supported. Please use a subdomain (e.g., cdn.example.com)',
  TOO_SHORT: `Hostname must be at least ${MIN_HOSTNAME_LENGTH} characters`,
  TOO_LONG: `Hostname must not exceed ${MAX_HOSTNAME_LENGTH} characters`,
  FORBIDDEN_SUBDOMAIN: 'This subdomain is reserved and cannot be used',
  ALREADY_EXISTS: 'This domain is already in use',
  VERIFICATION_FAILED: 'Domain verification failed. Please check your DNS records.',
  VERIFICATION_TIMEOUT:
    'Domain verification timed out. Please check your DNS records and try again.',
  CF_API_ERROR: 'Failed to communicate with Cloudflare API',
  FEATURE_DISABLED: 'Custom domains feature is not enabled',
  INSTANCE_LIMIT_REACHED: `This instance has reached the maximum limit of ${MAX_CUSTOM_DOMAINS} custom domains. Please contact your administrator.`,
} as const;
