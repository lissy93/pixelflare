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
  return (
    c.req.header('CF-Connecting-IP') ||
    c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

/**
 * Headers from client to forward to Cloudflare Images workers
 * These enable automatic client-aware optimizations and content negotiation,
 * based on user's browser/device/screen
 * - Accept: Format negotiation (WebP/AVIF/JPEG based on browser support)
 * - Sec-CH-DPR: Device pixel ratio for Retina displays
 * - Sec-CH-Viewport-Width: Viewport width for responsive sizing
 * - Sec-CH-Width: Image display width for responsive sizing
 *
 * Security: This is fine, since no auth or custom headers get sent
 */
const SAFE_CLIENT_HEADERS = [
  'Accept',
  'Sec-CH-DPR',
  'Sec-CH-Viewport-Width',
  'Sec-CH-Width',
] as const;

/**
 * Minimal request interface for header extraction
 */
interface MinimalRequest {
  header: (name: string) => string | undefined;
}

/**
 * Extract safe client headers for forwarding to Cloudflare Image Resizing.
 *
 * Uses explicit allowlist approach for security - only forwards headers
 * that are safe and useful for image optimization.
 *
 * @param contextOrReq - Hono context, minimal context, or request object with header() method
 * @returns HeadersInit object with only safe client headers
 */
export function extractSafeClientHeaders(
  contextOrReq: Context | { req: MinimalRequest } | MinimalRequest
): HeadersInit {
  const headers: Record<string, string> = {};

  // Extract the request object (handle both Context and minimal interfaces)
  let req: MinimalRequest;
  if ('req' in contextOrReq && contextOrReq.req && 'header' in contextOrReq.req) {
    req = contextOrReq.req;
  } else if ('header' in contextOrReq) {
    req = contextOrReq as MinimalRequest;
  } else {
    // Fallback - no valid request found
    return headers;
  }

  for (const headerName of SAFE_CLIENT_HEADERS) {
    const value = req.header(headerName);
    if (value) {
      headers[headerName] = value;
    }
  }

  return headers;
}
