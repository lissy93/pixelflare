/**
 * CDN Route Helpers
 * Shared utilities for CDN image serving
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import type { Env } from '@pixflare/shared/types';
import { writeDataPoint } from '@/lib/analytics';
import { getDb } from '@/lib/db';

export function trackImageServe(
  ctx: ExecutionContext,
  env: Env,
  data: {
    owner: string;
    imageId: string;
    variant: string;
    statusCode: number;
    bytesTransferred: number;
    cfIpCountry: string | null;
    referrer: string | null;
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
