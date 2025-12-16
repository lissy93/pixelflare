/**
 * Origin Validation Utilities
 * Secure domain matching for CORS
 */

/**
 * Check if origin matches allowed pattern
 * Supports exact matches and suffix patterns
 */
export function isOriginAllowed(origin: string, pattern: string): boolean {
  if (!origin || !pattern) return false;

  const originLower = origin.toLowerCase();
  const patternLower = pattern.toLowerCase();

  // Exact match
  if (originLower === patternLower) return true;

  // Suffix match (e.g., ".pages.dev" matches "foo.pages.dev")
  if (patternLower.startsWith('.')) {
    return originLower.endsWith(patternLower) || originLower.endsWith(patternLower.slice(1));
  }

  // Domain match (e.g., "example.com" matches "https://example.com" or "https://sub.example.com")
  try {
    const originUrl = new URL(originLower);
    const originHost = originUrl.hostname;

    // Exact hostname match
    if (originHost === patternLower) return true;

    // Subdomain match
    if (originHost.endsWith(`.${patternLower}`)) return true;
  } catch {
    // Invalid origin URL
    return false;
  }

  return false;
}

/**
 * Check if origin matches any of the allowed patterns
 */
export function isOriginAllowedByPatterns(origin: string, patterns: string[]): boolean {
  return patterns.some((pattern) => isOriginAllowed(origin, pattern));
}
