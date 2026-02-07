/**
 * HTTP Headers Configuration
 *
 * Headers used by the API to control caching, CORS, security, content delivery, etc
 * Most of these values are security-critical and should't really be modified
 *
 * Everything here is configured with pretty sensible defaults,
 * but I've documented each one in case you do need to adjust (at your own risk)
 */

// ============================================================================
// Cache Control Headers
// ============================================================================

/**
 * Tells browsers and CDN to cache response for x amount of time (1 year here),
 * and to treat it as immutable (becos it won't change).
 */
export const CACHE_CONTROL_IMMUTABLE = 'public, max-age=31536000, immutable';

/**
 * Prevent caching for private or user-specific content
 */
export const CACHE_CONTROL_PRIVATE = 'private, no-cache, must-revalidate';

/**
 * Used if the image variant is still being generated, server responds pending for 1 hour
 */
export const CACHE_CONTROL_VARIANT_PENDING = 'public, max-age=3600';

/**
 * Prevent all caching, used for private API responses. Don't change.
 */
export const CACHE_CONTROL_NO_STORE = 'no-store, no-cache, must-revalidate, proxy-revalidate';

/**
 * If an image isn't found, then cache that 404 response for 5 minutes
 */
export const CACHE_CONTROL_NOT_FOUND = 'public, max-age=300';

// ============================================================================
// CORS Headers
// ============================================================================

/**
 * This determines which origins (websites) can make requests to the CDN images.
 * Best practice is usually to specify a list of hosts. But this public instance,
 * I want to allow literally any site to embed images, so I use "*" to allow all.
 */
export const CORS_ALLOW_ALL_ORIGINS = '*';

/**
 * CORS to only allow fetching methods from frontend websites via API
 */
export const CORS_CDN_METHODS = 'GET, HEAD, OPTIONS';

/**
 * Allowed HTTP methods for CORS requests to API routes. Full CRUD operations.
 * Note that iff you're looking to restrict API methods, do it at the
 * route/permission level instead, and not via CORS (which is just a browser check)
 */
export const CORS_API_METHODS = 'GET, POST, PUT, PATCH, DELETE, OPTIONS';

/**
 * Specified which HTTP headers browser are allowd to send in CORS requests
 * Used by CDN and the API.
 * The only reason you'd need to modify this one, is if you're adding your own
 * authentication methods which need custom headers
 */
export const CORS_ALLOWED_HEADERS = 'Content-Type, Authorization';

/**
 * Determines how long (in seconds) browsers should cache CORS preflight responses
 */
export const CORS_MAX_AGE = '86400';

// ============================================================================
// Security Headers
// ============================================================================

/**
 * Prevents browsers from MIME-sniffing (guessing content types),
 * so they're forced to respect the Content-Type header instead
 */
export const X_CONTENT_TYPE_OPTIONS = 'nosniff';

/**
 * Prevents API routes from being embedded in iframes/frames/objects,
 * becase that would open you up to clickjacking attacks.
 */
export const X_FRAME_OPTIONS_DENY = 'DENY';

/**
 * Allows certain pages to be embeded if host is the same origin
 * If you need cross-origin embedding, adjust CSP frame-ancestors directive instead
 */
export const X_FRAME_OPTIONS_SAMEORIGIN = 'SAMEORIGIN';

/**
 * This controls how much referrer information is sent when users navigate away from your site.
 * The API and CDN uses it, and strict means we respect privacy but still send origin for same-origin requests.
 */

export const REFERRER_POLICY = 'strict-origin-when-cross-origin';

/**
 * Disable the browser features that we definitely don't need access to
 */
export const PERMISSIONS_POLICY = 'geolocation=(), microphone=(), camera=()';

/**
 * Prevent non-HTTPS connections to the site (for 1 year)
 * (Don't change this, because it prevents SSL-stripping attacks)
 */
export const STRICT_TRANSPORT_SECURITY = 'max-age=31536000; includeSubDomains; preload';

/**
 * Allows for images to be served to any origin
 * You could adjust this to just be the domains you want, but generally for an image
 * CDN, then you really want to let user's embed the images on any website
 */
export const CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN = 'cross-origin';

/**
 * Again, prevent the API from being called from any origin other than main site
 */
export const CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN = 'same-origin';

/**
 * Requires that the cross-origin resources get explicitly opt-in to being loaded
 */
export const CROSS_ORIGIN_EMBEDDER_POLICY = 'require-corp';

/**
 * To isolate current page from any pages which opened it (via js or href)
 */
export const CROSS_ORIGIN_OPENER_POLICY = 'same-origin';

// ============================================================================
// Content Security Policy
// ============================================================================

/**
 * Blocks all content loading for API routes (except /docs), becaue API returns JSON only
 */
export const CSP_API = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

/**
 * For the CDN routes, allow images and inline styles only (no scripts)
 */
export const CSP_CDN = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'";

/**
 * CSP_API_DOCS
 *
 * What: Content Security Policy for the /v1/docs route. Much less restrictive to allow Scalar
 * API Reference UI to work.
 *
 * Where: Used in API security middleware (packages/api/src/middleware/security.ts:38) specifically
 * for the /v1/docs route.
 *
 * Why: The Scalar API Reference is an interactive JavaScript application that needs to:
 * - Load scripts from CDN (jsdelivr.net) - hence 'script-src' includes that domain
 * - Use inline scripts and eval() for dynamic features - hence 'unsafe-inline' and 'unsafe-eval'
 * - Load fonts from Google Fonts - hence 'font-src' includes fonts.gstatic.com
 * - Load styles from CDN - hence 'style-src' includes CDN domains
 *
 * Yes, 'unsafe-inline' and 'unsafe-eval' reduce security, but this is a calculated trade-off:
 * - The /docs route has no user data, no authentication, no sensitive functionality
 * - The worst-case XSS impact is limited to the docs page itself
 * - The benefit (having interactive API documentation) outweighs the risk
 *
 * User modification: ⚠️ Only change if you use a different API documentation tool.
 * If you remove Scalar, you can use the strict CSP_API instead. If you use Redoc or Swagger UI,
 * you'll need to adjust the CDN domains accordingly.
 */

/**
 * This one is just for the API docs route, as we allow Scalar assets from jsdelivr
 */
export const CSP_API_DOCS =
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com https://fonts.scalar.com; connect-src 'self' https://cdn.jsdelivr.net;";

/**
 * CSP_AUTHJS
 *
 * Content Security Policy for Auth.js routes (/auth/*). Allows Auth.js to function properly with:
 * - Inline scripts for CSRF token handling
 * - Images from authjs.dev for provider logos
 * - Inline styles for Auth.js UI
 * - Form actions and fetch requests
 */
export const CSP_AUTHJS =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https://authjs.dev; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self';";

// ============================================================================
// Content Headers
// ============================================================================

/**
 * Tell browser to display images inline (instead of downloading as file)
 */
export const CONTENT_DISPOSITION_INLINE = 'inline';

/**
 * Tells browsers to download as a file, instead of displaying inline (for download endpoints)
 */
export const CONTENT_DISPOSITION_ATTACHMENT = 'attachment';

// ============================================================================
// Custom Application Headers
// ============================================================================

/**
 * The name of the header used for request trading IDs,
 * we use this for logging and debugging
 */
export const X_REQUEST_ID = 'X-Request-ID';

/**
 * Name of the custom header for bypassing auth, used for dev and the testing environment
 */
export const X_MOCK_AUTH = 'X-Mock-Auth';

/**
 * Header name for variant generation status
 */
export const X_VARIANT_STATUS = 'X-Variant-Status';

/**
 * Header name for the image ID for CDN responses
 */
export const X_IMAGE_ID = 'X-Image-ID';

// ============================================================================
// Legacy Headers
// ============================================================================

export const PRAGMA_NO_CACHE = 'no-cache';

export const EXPIRES_IMMEDIATE = '0';

// ============================================================================
// Header Sets (for convenience)
// ============================================================================

/**
 * Headers for the API responses
 */
export const SECURITY_HEADERS_API = {
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'X-Frame-Options': X_FRAME_OPTIONS_DENY,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN,
} as const;

/**
 * Security headers for the CDN responses
 */
export const SECURITY_HEADERS_CDN = {
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN,
} as const;

export const SECURITY_HEADERS = SECURITY_HEADERS_API;

/**
 * CORS headers for the CDN responses
 */
export const CORS_HEADERS_CDN = {
  'Access-Control-Allow-Origin': CORS_ALLOW_ALL_ORIGINS,
  'Access-Control-Allow-Methods': CORS_CDN_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
} as const;

/**
 * CORS headers for API preflight responses
 */
export const CORS_HEADERS_API_PREFLIGHT = {
  'Access-Control-Allow-Methods': CORS_API_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
  'Access-Control-Allow-Credentials': 'true',
} as const;

/**
 * Headers for responses that should not ever be cached
 */
export const NO_CACHE_HEADERS = {
  'Cache-Control': CACHE_CONTROL_NO_STORE,
  Pragma: PRAGMA_NO_CACHE,
  Expires: EXPIRES_IMMEDIATE,
} as const;

/**
 * Client Hints headers for enabling browser-aware optimizations.
 *
 * These headers tell browsers to send additional hints about device capabilities
 * and network conditions, enabling Cloudflare Image Resizing to automatically
 * optimize images based on:
 * - Device pixel ratio (DPR) for Retina displays
 * - Viewport dimensions for responsive sizing
 * - Image display width for optimal sizing
 *
 * NOTE: Client Hints are only sent by Chromium-based browsers and only work
 * when the HTML page that embeds the image opts into them. Since PixelFlare
 * is primarily an embedded image CDN, these headers are most useful when
 * serving HTML pages (e.g., gallery views, profile pages).
 *
 * For direct image embeds on third-party sites, Accept header format negotiation
 * is more effective (handled automatically via extractSafeClientHeaders).
 */
export const CLIENT_HINT_HEADERS = {
  'Accept-CH': 'Sec-CH-DPR, Sec-CH-Viewport-Width, Sec-CH-Width',
  'Critical-CH': 'Sec-CH-DPR',
  'Permissions-Policy': 'ch-dpr=(self), ch-viewport-width=(self), ch-width=(self)',
} as const;

export const HSTS_HEADER = STRICT_TRANSPORT_SECURITY;
