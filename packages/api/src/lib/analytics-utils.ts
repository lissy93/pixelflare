/**
 * Analytics Utility Functions
 *
 * Shared utilities for analytics data processing
 */

/**
 * Extract domain from referrer URL for grouping
 * Returns 'Direct' for empty/direct referrers
 *
 * @param referrer - The referrer URL to extract domain from
 * @returns The extracted domain or 'Direct' for empty referrers
 *
 * @example
 * extractDomain('https://www.example.com/page') // 'example.com'
 * extractDomain('') // 'Direct'
 * extractDomain('invalid-url') // 'invalid-url'
 */
export function extractDomain(referrer: string): string {
  if (!referrer || referrer === 'Direct' || referrer === '') {
    return 'Direct';
  }

  try {
    const url = new URL(referrer);
    let domain = url.hostname;
    // Remove www. prefix for cleaner display
    if (domain.startsWith('www.')) {
      domain = domain.slice(4);
    }
    return domain;
  } catch {
    // If URL parsing fails, return as-is
    return referrer;
  }
}
