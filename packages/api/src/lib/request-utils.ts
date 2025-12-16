/**
 * Request utility functions
 * Common helpers for extracting data from requests
 */

import type { Context } from 'hono';

/**
 * Extract client IP from request headers
 * Uses Cloudflare's CF-Connecting-IP header with fallback to X-Forwarded-For
 */
export function getClientIp(c: Context): string {
  return c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'unknown';
}
