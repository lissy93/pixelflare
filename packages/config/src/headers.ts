/**
 * HTTP Headers Configuration
 * All HTTP header values and constants used across the application
 */

// ============================================================================
// Cache Control Headers
// ============================================================================

/** Cache for 1 year, browser never revalidates (for immutable content like images) */
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

/** No caching at all (for private/sensitive content) */
export const CACHE_CONTROL_PRIVATE = 'private, no-cache, must-revalidate';

/** Cache for 1 hour (for variants being generated) */
export const CACHE_CONTROL_VARIANT_PENDING = 'public, max-age=3600';

/** No caching, always revalidate (for API responses) */
export const CACHE_CONTROL_NO_STORE = 'no-store, no-cache, must-revalidate, proxy-revalidate';

/** Cache 404s for 5 minutes */
export const CACHE_CONTROL_NOT_FOUND = 'public, max-age=300';

// ============================================================================
// CORS Headers
// ============================================================================

/** Allow embedding from anywhere (CDN images) */
export const CORS_ALLOW_ALL_ORIGINS = '*';

/** CORS methods for CDN (read-only) */
export const CORS_CDN_METHODS = 'GET, HEAD, OPTIONS';

/** CORS methods for API (full CRUD) */
export const CORS_API_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';

/** CORS allowed headers */
export const CORS_ALLOWED_HEADERS = 'Content-Type, Authorization';

/** CORS preflight cache duration (24 hours) */
export const CORS_MAX_AGE = '86400';

// ============================================================================
// Security Headers
// ============================================================================

/** Prevent MIME type sniffing */
export const X_CONTENT_TYPE_OPTIONS = 'nosniff';

/** Prevent clickjacking (API only - CDN should allow embedding) */
export const X_FRAME_OPTIONS_DENY = 'DENY';

/** Allow same-origin framing (for CDN embedding) */
export const X_FRAME_OPTIONS_SAMEORIGIN = 'SAMEORIGIN';

/** @deprecated X-XSS-Protection is deprecated and can introduce vulnerabilities. Rely on CSP instead. */
export const X_XSS_PROTECTION = '1; mode=block';

/** Referrer policy for privacy */
export const REFERRER_POLICY = 'strict-origin-when-cross-origin';

/** Permissions policy (disable geolocation, mic, camera) */
export const PERMISSIONS_POLICY = 'geolocation=(), microphone=(), camera=()';

/** HSTS - Force HTTPS for 1 year, including subdomains */
export const STRICT_TRANSPORT_SECURITY = 'max-age=31536000; includeSubDomains; preload';

/** Cross-Origin-Resource-Policy for CDN (allow cross-origin access) */
export const CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN = 'cross-origin';

/** Cross-Origin-Resource-Policy for API (same-origin only) */
export const CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN = 'same-origin';

/** Cross-Origin-Embedder-Policy (for advanced isolation) */
export const CROSS_ORIGIN_EMBEDDER_POLICY = 'require-corp';

/** Cross-Origin-Opener-Policy (for advanced isolation) */
export const CROSS_ORIGIN_OPENER_POLICY = 'same-origin';

// ============================================================================
// Content Security Policy
// ============================================================================

/** CSP for API routes (very strict - no content allowed) */
export const CSP_API = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

/** CSP for CDN image delivery (allows image embedding anywhere) */
export const CSP_CDN = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'";

/** CSP for API docs route (allows Scalar UI to work) */
export const CSP_API_DOCS =
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com; connect-src 'self' https://cdn.jsdelivr.net;";

// ============================================================================
// Content Headers
// ============================================================================

/** Display images inline in browser (not as download) */
export const CONTENT_DISPOSITION_INLINE = 'inline';

/** Force download */
export const CONTENT_DISPOSITION_ATTACHMENT = 'attachment';

// ============================================================================
// Custom Application Headers
// ============================================================================

/** Request tracing ID header (added to all requests/responses) */
export const X_REQUEST_ID = 'X-Request-ID';

/** Custom header for mock authentication (dev/testing only) */
export const X_MOCK_AUTH = 'X-Mock-Auth';

/** Status of variant generation (generating, unavailable, ready) */
export const X_VARIANT_STATUS = 'X-Variant-Status';

/** Image ID for CDN responses */
export const X_IMAGE_ID = 'X-Image-ID';

// ============================================================================
// Other Headers
// ============================================================================

/** Pragma no-cache (legacy HTTP/1.0 support) */
export const PRAGMA_NO_CACHE = 'no-cache';

/** Expire immediately (legacy support) */
export const EXPIRES_IMMEDIATE = '0';

// ============================================================================
// Header Sets (for convenience)
// ============================================================================

/**
 * Standard security headers for API routes
 */
export const SECURITY_HEADERS_API = {
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'X-Frame-Options': X_FRAME_OPTIONS_DENY,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN,
} as const;

/**
 * Standard security headers for CDN routes (allows embedding)
 */
export const SECURITY_HEADERS_CDN = {
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN,
} as const;

/**
 * @deprecated Use SECURITY_HEADERS_API or SECURITY_HEADERS_CDN instead
 * Legacy export for backwards compatibility
 */
export const SECURITY_HEADERS = SECURITY_HEADERS_API;

/**
 * CORS headers for CDN (public images)
 */
export const CORS_HEADERS_CDN = {
  'Access-Control-Allow-Origin': CORS_ALLOW_ALL_ORIGINS,
  'Access-Control-Allow-Methods': CORS_CDN_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
} as const;

/**
 * CORS headers for API preflight (authenticated)
 */
export const CORS_HEADERS_API_PREFLIGHT = {
  'Access-Control-Allow-Methods': CORS_API_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
  'Access-Control-Allow-Credentials': 'true',
} as const;

/**
 * Cache busting headers (prevent caching entirely)
 */
export const NO_CACHE_HEADERS = {
  'Cache-Control': CACHE_CONTROL_NO_STORE,
  Pragma: PRAGMA_NO_CACHE,
  Expires: EXPIRES_IMMEDIATE,
} as const;

// ============================================================================
// Backwards Compatibility Exports
// ============================================================================

/** @deprecated Use STRICT_TRANSPORT_SECURITY instead */
export const HSTS_HEADER = STRICT_TRANSPORT_SECURITY;
