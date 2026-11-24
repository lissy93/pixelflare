/**
 * Pixelflare CDN - Shared Utilities
 *
 * General utility functions used across packages.
 */

import { SHORT_ID_LENGTH } from '@pixflare/config';

/**
 * Generate a random short ID (lowercase alphanumeric)
 */
export function generateShortId(length: number = SHORT_ID_LENGTH): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';

  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return result;
}

/**
 * Get current ISO timestamp
 */
export function now(): string {
  return new Date().toISOString();
}

/**
 * Check if a string is a valid ISO timestamp
 */
export function isValidIsoTimestamp(value: string): boolean {
  const date = new Date(value);
  return !isNaN(date.getTime()) && date.toISOString() === value;
}

/**
 * Parse JSON safely with fallback
 */
export function parseJsonSafe<T>(value: string | null | undefined, fallback: T): T {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

/**
 * Convert boolean-ish values to boolean
 */
export function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    return value.toLowerCase() === 'true' || value === '1';
  }

  return Boolean(value);
}

/**
 * Sleep for a given number of milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Truncate string to max length with ellipsis
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) {
    return str;
  }

  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Format bytes to human readable string
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  // eslint-disable-next-line security/detect-object-injection -- Safe: i is bounded by sizes array length
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// What the referrer column holds for requests sent without a Referer header, old values included
const DIRECT_REFERRERS = new Set(['', 'Direct', 'Unknown', 'Direct/Unknown']);

/**
 * Whether a stored referrer means the request had no Referer header
 */
export function isDirectReferrer(referrer: string): boolean {
  return DIRECT_REFERRERS.has(referrer);
}

/**
 * Host a referrer URL is grouped under in stats, without www, or 'Direct' if there wasn't one
 * Anything that doesn't parse as a URL with a host is kept as it is
 */
export function getReferrerHost(referrer: string): string {
  if (isDirectReferrer(referrer)) return 'Direct';
  try {
    const { hostname } = new URL(referrer);
    const host = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
    return host || referrer;
  } catch {
    return referrer;
  }
}

/**
 * Create a hash from a string (simple djb2)
 * NOTE: This is NOT cryptographically secure - use crypto API for real hashing
 */
export function simpleHash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) + hash + str.charCodeAt(i);
  }
  return hash >>> 0; // Convert to unsigned 32-bit integer
}

/**
 * Debounce function calls
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (...args: Parameters<T>) {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
    }, waitMs);
  };
}

/**
 * Deep clone an object (simple JSON-based approach)
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}
