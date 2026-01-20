/**
 * Webhook Service - URL Validation
 * Security checks for webhook URLs to prevent SSRF attacks
 */

import { ValidationError } from '@/lib/errors';

/**
 * Validate webhook URL for security
 * - Must be HTTPS
 * - No localhost
 * - No private IP ranges
 * - No link-local addresses
 */
export function validateWebhookUrl(url: string): void {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new ValidationError('Invalid URL format');
  }

  // Must be HTTPS
  if (parsed.protocol !== 'https:') {
    throw new ValidationError('Webhook URL must use HTTPS protocol');
  }

  // No localhost
  if (
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '::1'
  ) {
    throw new ValidationError('Localhost URLs are not allowed');
  }

  // No private IP ranges
  if (isPrivateIP(parsed.hostname)) {
    throw new ValidationError('Private IP addresses are not allowed');
  }

  // No link-local (169.254.0.0/16, fe80::/10)
  if (isLinkLocalIP(parsed.hostname)) {
    throw new ValidationError('Link-local addresses are not allowed');
  }

  // No IP-based URLs (require domain names for better security)
  if (isIPAddress(parsed.hostname)) {
    throw new ValidationError('IP-based URLs are not allowed, use domain names');
  }
}

/**
 * Check if hostname is a private IP address
 * Private ranges: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16
 */
function isPrivateIP(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;

  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.some((n) => isNaN(n) || n < 0 || n > 255)) return false;

  // 10.0.0.0/8
  if (nums[0] === 10) return true;

  // 172.16.0.0/12
  if (nums[0] === 172 && nums[1] >= 16 && nums[1] <= 31) return true;

  // 192.168.0.0/16
  if (nums[0] === 192 && nums[1] === 168) return true;

  return false;
}

/**
 * Check if hostname is a link-local address
 * 169.254.0.0/16
 */
function isLinkLocalIP(hostname: string): boolean {
  const parts = hostname.split('.');
  if (parts.length !== 4) return false;

  const nums = parts.map((p) => parseInt(p, 10));
  if (nums.some((n) => isNaN(n) || n < 0 || n > 255)) return false;

  return nums[0] === 169 && nums[1] === 254;
}

/**
 * Check if hostname is an IP address (v4 or v6)
 */
function isIPAddress(hostname: string): boolean {
  // IPv4 - explicit pattern to avoid ReDoS warning
  const ipv4Pattern = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
  if (ipv4Pattern.test(hostname)) return true;

  // IPv6 (simplified check)
  if (hostname.includes(':')) return true;

  return false;
}

/**
 * Generate a secure random secret for webhook signing
 * Returns 64-character hex string (32 bytes)
 */
export function generateWebhookSecret(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
