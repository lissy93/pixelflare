/**
 * Referrer Utility Functions
 * Helpers for displaying and formatting referrer URLs in analytics
 */

/**
 * Check if referrer is Direct/Unknown (no referrer header)
 */
export function isDirectReferrer(url: string): boolean {
  return url === 'Direct' || url === '' || url === 'Unknown' || url === 'Direct/Unknown';
}

/**
 * Extract domain from full referrer URL
 * Returns the hostname without protocol
 *
 * Examples:
 *   https://example.com/path -> example.com
 *   http://subdomain.example.com:8080/path -> subdomain.example.com
 *   Direct -> Direct
 */
export function getReferrerDomain(url: string): string {
  if (isDirectReferrer(url)) {
    return 'Direct';
  }

  try {
    const parsed = new URL(url);
    return parsed.hostname;
  } catch {
    // If URL is malformed, return as-is
    return url;
  }
}

/**
 * Format referrer URL for display
 * Shortens long URLs and removes protocol
 *
 * Examples:
 *   https://example.com/very/long/path -> example.com/very/long/path
 *   http://example.com -> example.com
 *   Direct -> Direct
 */
export function formatReferrerUrl(url: string, maxLength: number = 60): string {
  if (isDirectReferrer(url)) {
    return 'Direct / No Referrer';
  }

  try {
    const parsed = new URL(url);
    let formatted = parsed.hostname + parsed.pathname;

    // Remove trailing slash
    if (formatted.endsWith('/')) {
      formatted = formatted.slice(0, -1);
    }

    // Add query string indicator if present
    if (parsed.search) {
      formatted += '?...';
    }

    // Truncate if too long
    if (formatted.length > maxLength) {
      formatted = formatted.slice(0, maxLength - 3) + '...';
    }

    return formatted;
  } catch {
    // If URL is malformed, truncate as-is
    if (url.length > maxLength) {
      return url.slice(0, maxLength - 3) + '...';
    }
    return url;
  }
}

/**
 * Get favicon URL for a referrer domain
 * Uses Google's favicon service with fallback
 *
 * @param url Full referrer URL or domain
 * @returns Favicon URL or null for Direct referrers
 */
export function getReferrerFavicon(url: string): string | null {
  if (isDirectReferrer(url)) {
    return null;
  }
  const domain = getReferrerDomain(url);

  if (domain === 'Direct') {
    return null;
  }
  return `https://favicon.im/${encodeURIComponent(domain)}?throw-error-on-404=true `;
}

/**
 * Get display name for referrer (shortened for tables/lists)
 *
 * Examples:
 *   https://www.example.com/path -> example.com
 *   https://subdomain.example.com -> subdomain.example.com
 *   Direct -> Direct
 */
export function getReferrerDisplayName(url: string, includeWww: boolean = false): string {
  if (isDirectReferrer(url)) {
    return 'Direct';
  }

  const domain = getReferrerDomain(url);

  if (!includeWww && domain.startsWith('www.')) {
    return domain.slice(4);
  }

  return domain;
}

/**
 * Parse full URL details for tooltip/expanded view
 */
export interface ReferrerDetails {
  full_url: string;
  domain: string;
  path: string;
  is_direct: boolean;
  display_name: string;
  favicon_url: string | null;
}

export function parseReferrerDetails(url: string): ReferrerDetails {
  const is_direct = isDirectReferrer(url);

  if (is_direct) {
    return {
      full_url: 'Direct',
      domain: 'Direct',
      path: '',
      is_direct: true,
      display_name: 'Direct / No Referrer',
      favicon_url: null,
    };
  }

  try {
    const parsed = new URL(url);
    return {
      full_url: url,
      domain: parsed.hostname,
      path: parsed.pathname + parsed.search + parsed.hash,
      is_direct: false,
      display_name: getReferrerDisplayName(url),
      favicon_url: getReferrerFavicon(url),
    };
  } catch {
    return {
      full_url: url,
      domain: url,
      path: '',
      is_direct: false,
      display_name: url,
      favicon_url: null,
    };
  }
}

/**
 * Group referrer data by domain
 * Takes a list of referrer URLs and groups them by domain with aggregated stats
 */
export interface ReferrerItem {
  referrer: string;
  count: number;
  bandwidth_bytes?: number;
}

export interface GroupedReferrerDomain {
  domain: string;
  display_name: string;
  favicon_url: string | null;
  is_direct: boolean;
  total_count: number;
  total_bandwidth: number;
  urls: Array<{
    url: string;
    path: string;
    count: number;
    bandwidth_bytes: number;
    percentage: number;
  }>;
}

export function groupReferrersByDomain(referrers: ReferrerItem[]): GroupedReferrerDomain[] {
  // Group by domain
  const domainMap = new Map<string, GroupedReferrerDomain>();

  for (const ref of referrers) {
    const details = parseReferrerDetails(ref.referrer);
    const domain = details.domain;

    if (!domainMap.has(domain)) {
      domainMap.set(domain, {
        domain,
        display_name: details.is_direct ? 'Direct / No Referrer' : domain,
        favicon_url: details.favicon_url,
        is_direct: details.is_direct,
        total_count: 0,
        total_bandwidth: 0,
        urls: [],
      });
    }

    const group = domainMap.get(domain)!;
    group.total_count += ref.count;
    group.total_bandwidth += ref.bandwidth_bytes || 0;

    // Add or merge URL details (deduplicate by path)
    const path = details.path || '/';
    const existing = group.urls.find((u) => u.path === path);
    if (existing) {
      existing.count += ref.count;
      existing.bandwidth_bytes += ref.bandwidth_bytes || 0;
    } else {
      group.urls.push({
        url: ref.referrer,
        path,
        count: ref.count,
        bandwidth_bytes: ref.bandwidth_bytes || 0,
        percentage: 0, // Will calculate after grouping
      });
    }
  }

  // Convert to array and sort by total count
  const grouped = Array.from(domainMap.values()).sort((a, b) => b.total_count - a.total_count);

  // Calculate percentages within each domain
  for (const group of grouped) {
    group.urls.sort((a, b) => b.count - a.count);
    for (const url of group.urls) {
      url.percentage = (url.count / group.total_count) * 100;
    }
  }

  return grouped;
}
