/**
 * CDN Route Helpers
 * Shared utilities for CDN image serving
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import type { UrlSafeImageFormat } from '@pixflare/config';
import { normalizeImageFormat as normalizeFormatBase } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { writeDataPoint } from '@/lib/analytics';
import { getDb } from '@/lib/db';

/** Extract country code from CF-IPCountry header, falling back to request.cf.country */
export function getCountry(c: {
  req: { header: (name: string) => string | undefined; raw: { cf?: unknown } };
}): string | null {
  const fromHeader = c.req.header('CF-IPCountry');
  if (fromHeader) return fromHeader;
  const cf = c.req.raw.cf as Record<string, unknown> | undefined;
  return (cf?.country as string) || null;
}

// Only the bit of ExecutionContext we use, Hono and workers-types disagree on the rest
export type WaitUntilContext = { waitUntil: (promise: Promise<unknown>) => void };

export function trackImageServe(
  ctx: WaitUntilContext,
  env: Env,
  data: {
    owner: string;
    imageId: string;
    variant: string;
    statusCode: number;
    bytesTransferred: number;
    cfIpCountry: string | null;
    referrer: string | null;
    requestedFormat?: string | null;
  }
): void {
  ctx.waitUntil(
    writeDataPoint(env, {
      owner: data.owner,
      imageId: data.imageId,
      variant: data.variant,
      statusCode: data.statusCode,
      country: data.cfIpCountry,
      referrer: data.referrer,
      bytesTransferred: data.bytesTransferred,
      requestedFormat: data.requestedFormat || null,
      requestId: crypto.randomUUID(),
    })
  );
}

/**
 * Verify access to private images
 * Returns the authenticated owner, or null if not authenticated
 * SECURITY: This function does NOT take imageOwner as input to prevent TOCTOU race conditions
 */
export async function getAuthenticatedOwner(c: {
  req: { header: (name: string) => string | undefined };
  env: Env;
}): Promise<string | null> {
  const { verifyAccessJwt, verifyApiKey } = await import('@/middleware/auth');

  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.substring(7);

    const clientIp =
      c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for')?.split(',')[0];
    const apiKeyResult = await verifyApiKey(token, c.env, clientIp);
    if (apiKeyResult) {
      if (!apiKeyResult.scopes.includes('read')) {
        return null;
      }
      return apiKeyResult.owner;
    }

    if (c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
      const claims = await verifyAccessJwt(token, c.env.CF_ACCESS_CERTS_URL, c.env.CF_ACCESS_AUD);
      if (claims) {
        const { extractOwnerFromClaims } = await import('@/middleware/auth');
        const db = getDb(c.env.DB);
        return await extractOwnerFromClaims(claims, db);
      }
    }
  }

  let accessJwt = c.req.header('Cf-Access-Jwt-Assertion');
  if (!accessJwt) {
    const cookieHeader = c.req.header('Cookie');
    if (cookieHeader) {
      const match = cookieHeader.match(/CF_Authorization=([^;]+)/);
      if (match) {
        accessJwt = match[1];
      }
    }
  }

  if (accessJwt && c.env.CF_ACCESS_CERTS_URL && c.env.CF_ACCESS_AUD) {
    const claims = await verifyAccessJwt(accessJwt, c.env.CF_ACCESS_CERTS_URL, c.env.CF_ACCESS_AUD);
    if (claims) {
      const { extractOwnerFromClaims } = await import('@/middleware/auth');
      const db = getDb(c.env.DB);
      return await extractOwnerFromClaims(claims, db);
    }
  }

  return null;
}

/**
 * Count custom variants for an image
 * Custom variants are stored at: owner/album/filename-custom-{variantKey}
 */
export async function countCustomVariants(
  bucket: R2Bucket,
  owner: string,
  album: string,
  filename: string
): Promise<number> {
  const prefix = `${owner}/${album}/${filename}-custom-`;
  const listed = await bucket.list({ prefix });
  return listed.objects.length;
}

/**
 * Normalize and validate image format from user input
 *
 * This is a CDN helper wrapper around the core normalization function.
 * Use this for all user input format normalization across CDN routes.
 *
 * Handles:
 * - Case normalization (JPG → jpg)
 * - Alias normalization (jpg → jpeg)
 * - Validation against whitelist
 *
 * @param input - Raw format string from user (URL extension, query param, etc.)
 * @returns Normalized UrlSafeImageFormat or null if invalid
 *
 * @example
 * normalizeImageFormat('JPG') // 'jpeg'
 * normalizeImageFormat('jpg') // 'jpeg'
 * normalizeImageFormat('webp') // 'webp'
 * normalizeImageFormat('AVIF') // 'avif'
 * normalizeImageFormat('invalid') // null
 */
export function normalizeImageFormat(input: string): UrlSafeImageFormat | null {
  return normalizeFormatBase(input);
}

/**
 * Security headers for SVG responses to prevent XSS via embedded scripts.
 * SVGs can contain <script>, onload handlers, and other executable content.
 * These headers block script execution while allowing the SVG to render visually.
 */
export function getSvgSecurityHeaders(contentType: string): Record<string, string> {
  if (contentType === 'image/svg+xml') {
    return {
      'Content-Security-Policy': "script-src 'none'",
      'Content-Disposition': 'inline; filename="image.svg"',
    };
  }
  return {};
}
