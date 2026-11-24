/**
 * Chart Helper Utilities
 *
 * Common utilities for formatting and configuring charts.
 */

import { formatBytes } from './format';

/**
 * Format large numbers with K, M, B suffixes
 */
export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(1)}B`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}K`;
  }
  return value.toString();
}

/**
 * Format number with commas for thousands
 */
export function formatNumber(value: number): string {
  return value.toLocaleString();
}

/**
 * Calculate percentage change between two values
 */
export function calculatePercentageChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

/**
 * Format percentage with sign and decimals
 */
export function formatPercentage(value: number, decimals: number = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Get appropriate formatter based on metric type
 */
export function getMetricFormatter(
  metric: 'bandwidth' | 'requests' | 'count'
): (val: number) => string {
  switch (metric) {
    case 'bandwidth':
      return (val: number) => formatBytes(val);
    case 'requests':
    case 'count':
      return (val: number) => formatCompactNumber(val);
    default:
      return (val: number) => val.toString();
  }
}

/**
 * Get country name from ISO code
 */
export function getCountryName(code: string): string {
  if (!code || code === 'XX') return 'Unknown';
  try {
    const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
}

/**
 * Get country flag emoji from ISO code
 */
export function getCountryFlag(code: string): string {
  // Cloudflare's XX (unknown) and T1 (Tor) aren't real countries, so they get a globe
  if (!/^[a-z]{2}$/i.test(code) || code === 'XX') return '🌍';

  // Convert ISO code to flag emoji
  const codePoints = code
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));

  return String.fromCodePoint(...codePoints);
}

/**
 * Format date for chart axes
 */
export function formatChartDate(dateStr: string): string {
  const date = new Date(dateStr);
  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = date.getDate();
  return `${month} ${day}`;
}

/**
 * Shorten variant names for display
 */
export function formatVariantName(variant: string): string {
  const nameMap: Record<string, string> = {
    original: 'Original',
    w1024: '1024px',
    thumb: 'Thumbnail',
    'og-image': 'OG Image',
  };
  return nameMap[variant] || variant;
}

/**
 * Sort data by value descending and take top N
 */
export function getTopN<T>(data: T[], getValue: (item: T) => number, n: number): T[] {
  return [...data].sort((a, b) => getValue(b) - getValue(a)).slice(0, n);
}

/**
 * Group "Others" for pie charts when there are too many slices
 */
export function groupSmallSlices<T extends { name: string; value: number }>(
  data: T[],
  threshold: number = 5
): T[] {
  if (data.length <= threshold) return data;

  const sorted = [...data].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, threshold - 1);
  const others = sorted.slice(threshold - 1);

  if (others.length === 0) return top;

  const othersSum = others.reduce((sum, item) => sum + item.value, 0);

  return [
    ...top,
    {
      name: 'Others',
      value: othersSum,
    } as T,
  ];
}

/**
 * Generate color with opacity
 */
export function withOpacity(color: string, opacity: number): string {
  // Simple opacity for hex colors
  if (color.startsWith('#')) {
    const alpha = Math.round(opacity * 255)
      .toString(16)
      .padStart(2, '0');
    return `${color}${alpha}`;
  }
  return color;
}
