/**
 * CDN Encrypted Image Serving
 * Handles serving of encrypted images with token verification
 */

import { CORS_HEADERS_CDN, type VariantPreset } from '@pixflare/config';
import type { Env } from '@pixflare/shared/types';
import { getLogger } from '@/middleware/logging';
import {
  getCountry,
  trackImageServe,
  getSvgSecurityHeaders,
  type WaitUntilContext,
} from './helpers';

interface EncryptedImageContext {
  req: { header: (name: string) => string | undefined; url: string; raw: { cf?: unknown } };
  env: Env;
  json: (data: unknown, status: number) => Response;
  executionCtx: WaitUntilContext;
}

interface ImageMetadata {
  id: string;
  owner: string;
  key_version: number | null;
  content_type: string | null;
}

export async function serveEncryptedImage(
  c: EncryptedImageContext,
  image: ImageMetadata,
  r2Key: string,
  variant: VariantPreset,
  accessToken: string
): Promise<Response> {
  const logger = getLogger(c);

  if (!c.env.ENCRYPTION_ROOT_KEY) {
    logger.error('Encryption not configured but encrypted image requested', undefined, {
      imageId: image.id,
    });
    return c.json({ code: 'SERVICE_UNAVAILABLE', message: 'Encryption not configured' }, 503);
  }

  if (!image.key_version) {
    logger.error('Encrypted image missing key version', undefined, { imageId: image.id });
    return c.json({ code: 'INTERNAL_ERROR', message: 'Invalid encryption metadata' }, 500);
  }

  const { verifyAccessToken } = await import('@/lib/encryption');
  const tokenVerification = await verifyAccessToken(accessToken, c.env.UPLOAD_TOKEN_SECRET);

  if (!tokenVerification || !tokenVerification.valid) {
    return c.json({ code: 'UNAUTHORIZED', message: 'Invalid or expired access token' }, 401);
  }

  if (tokenVerification.imageId !== image.id) {
    return c.json({ code: 'FORBIDDEN', message: 'Token does not match image' }, 403);
  }

  const tokenVariant = tokenVerification.variant || 'original';
  if (tokenVariant !== variant) {
    return c.json({ code: 'FORBIDDEN', message: 'Token does not match variant' }, 403);
  }

  try {
    const { getEncryptedObject } = await import('@/lib/storage');
    const encryptedData = await getEncryptedObject(c.env.R2_BUCKET, r2Key);

    if (!encryptedData) {
      return c.json({ code: 'NOT_FOUND', message: 'Encrypted image not found' }, 404);
    }

    const { parseEncryptionMetadata, getTMK, unwrapCEK, decryptImageBytes } =
      await import('@/lib/encryption');
    const metadata = parseEncryptionMetadata(encryptedData.metadata);

    const tmk = await getTMK(image.owner, metadata.kver, c.env.KV_CACHE, c.env.ENCRYPTION_ROOT_KEY);

    if (!tmk) {
      logger.error('TMK not found for encrypted image', undefined, {
        imageId: image.id,
        kver: metadata.kver,
      });
      return c.json({ code: 'INTERNAL_ERROR', message: 'Decryption key not found' }, 500);
    }

    const cek = await unwrapCEK(metadata.wrapped_cek, tmk, metadata.aad);

    const ivBytes = Uint8Array.from(atob(metadata.iv.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
      c.charCodeAt(0)
    );
    const plainBytes = await decryptImageBytes(
      new Uint8Array(encryptedData.body),
      cek,
      ivBytes,
      metadata.aad
    );

    trackImageServe(c.executionCtx, c.env, {
      owner: image.owner,
      imageId: image.id,
      variant,
      statusCode: 200,
      bytesTransferred: plainBytes.byteLength,
      cfIpCountry: getCountry(c),
      referrer: c.req.header('Referer') || null,
      requestedFormat: null,
    });

    return new Response(plainBytes as BodyInit, {
      headers: {
        'Content-Type': metadata.contentType,
        'Cache-Control': 'private, max-age=300',
        'X-Variant-Status': variant,
        'X-Encrypted': '1',
        ...getSvgSecurityHeaders(metadata.contentType),
        ...CORS_HEADERS_CDN,
      },
    });
  } catch (error) {
    logger.error('Failed to decrypt image', error, { imageId: image.id });
    return c.json({ code: 'INTERNAL_ERROR', message: 'Decryption failed' }, 500);
  }
}
