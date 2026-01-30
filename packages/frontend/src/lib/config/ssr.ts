/**
 * SSR Configuration
 *
 * Determines if server-side rendering should be enabled based on authentication mode.
 *
 * Why this matters:
 * - Cloudflare Access: Cookies are subdomain-specific (app.example.com vs api.example.com)
 *   SSR would fail because server can't access cookies from different subdomain
 * - Auth.js: Cookies configured with domain=.example.com for cross-subdomain sharing
 *   SSR works perfectly after cookie domain fix
 *
 * Configuration:
 * - VITE_DISABLE_SSR=true: Force SSR off (manual override)
 * - VITE_DISABLE_SSR=false: Force SSR on (manual override)
 * - Not set: Auto-detect based on AUTH_MODE
 *
 * Auto-detection logic:
 * - AUTH_MODE=cloudflare: SSR disabled (cookies don't cross subdomains)
 * - AUTH_MODE=authjs: SSR enabled (cookies work across subdomains)
 * - AUTH_MODE=none: SSR enabled (no auth needed)
 * - Default: SSR disabled (safe default for Cloudflare Access)
 */

const { VITE_DISABLE_SSR, VITE_AUTH_MODE } = import.meta.env;

/**
 * Determine if SSR should be enabled
 * @returns true if SSR is enabled, false if disabled
 */
export const SSR_ENABLED = (() => {
  // Explicit override from environment variable
  if (VITE_DISABLE_SSR !== undefined && VITE_DISABLE_SSR !== '') {
    const disabled = VITE_DISABLE_SSR === 'true' || VITE_DISABLE_SSR === true;
    return !disabled;
  }

  // Auto-detect based on AUTH_MODE
  // Handle both undefined and empty string cases
  const authMode = VITE_AUTH_MODE && VITE_AUTH_MODE !== '' ? VITE_AUTH_MODE : 'cloudflare';

  // SSR configuration by auth mode:
  // - Cloudflare Access: SSR disabled (cookies are subdomain-specific)
  // - Auth.js: SSR enabled (cookies work across subdomains with domain attribute)
  // - None: SSR enabled (no auth needed)

  switch (authMode) {
    case 'authjs':
    case 'none':
      return true;
    case 'cloudflare':
    default:
      return false;
  }
})();

// SSR configuration is applied at build time - check browser console in dev mode
// or review build output to see which mode is active
