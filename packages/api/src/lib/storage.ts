/**
 * Pixelflare CDN - R2 Storage Utilities
 *
 * Functions for interacting with Cloudflare R2 storage.
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import type { VariantPreset, UrlSafeImageFormat } from '@pixflare/config';
import { PRESIGNED_URL_EXPIRATION_SECONDS } from '@pixflare/config';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';

/**
 * Generate a signed PUT URL for R2 upload
 * Returns a URL that the client can use to upload directly to R2 via our upload endpoint
 */
export async function generateSignedUploadUrl(
  imageId: string,
  apiHost: string,
  uploadSecret: string,
  expiresIn: number = PRESIGNED_URL_EXPIRATION_SECONDS
): Promise<{ url: string; expiresAt: string }> {
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  // Generate a secure upload token with HMAC signature
  const uploadToken = await generateUploadToken(imageId, expiresAt, uploadSecret);

  // Ensure apiHost has a protocol (HTTPS by default, HTTP for localhost/dev)
  const isLocal =
    apiHost.includes('localhost') || apiHost.includes('127.0.0.1') || apiHost.includes('0.0.0.0');
  const protocol = isLocal ? 'http' : 'https';
  const hostWithProtocol = apiHost.startsWith('http') ? apiHost : `${protocol}://${apiHost}`;

  // Return URL pointing to our upload endpoint
  const url = `${hostWithProtocol}/v1/upload/${imageId}?token=${uploadToken}`;

  return { url, expiresAt };
}

/**
 * Generate an upload token with HMAC-SHA256 signature
 * SECURITY: Uses crypto.subtle to create unforgeable tokens
 */
async function generateUploadToken(
  imageId: string,
  expiresAt: string,
  uploadSecret: string
): Promise<string> {
  const payload = JSON.stringify({
    imageId,
    expiresAt,
  });

  // Create HMAC signature using crypto.subtle
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(uploadSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
  const signatureHex = Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  // Return base64(payload).signature format
  return `${btoa(payload)}.${signatureHex}`;
}

/**
 * Verify upload token signature and expiration
 * SECURITY: Validates HMAC signature to prevent token forgery
 */
export async function verifyUploadToken(
  token: string,
  imageId: string,
  uploadSecret: string
): Promise<boolean> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return false;
    }

    const [payloadB64, signature] = parts;
    const payload = JSON.parse(atob(payloadB64));

    // Check if token is for the correct image
    if (payload.imageId !== imageId) {
      return false;
    }

    // Check if token has expired
    const expiresAt = new Date(payload.expiresAt);
    if (expiresAt < new Date()) {
      return false;
    }

    // Verify HMAC signature
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(uploadSecret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const expectedSignature = Uint8Array.from(
      signature.match(/.{1,2}/g)!.map((byte) => parseInt(byte, 16))
    );

    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      expectedSignature,
      encoder.encode(JSON.stringify(payload))
    );

    return valid;
  } catch {
    return false;
  }
}

/**
 * Check if an object exists in R2
 */
export async function objectExists(bucket: R2Bucket, key: string): Promise<boolean> {
  const object = await bucket.head(key);
  return object !== null;
}

/**
 * Get object metadata from R2
 */
export async function getObjectMetadata(
  bucket: R2Bucket,
  key: string
): Promise<{
  size: number;
  contentType: string;
  customMetadata?: Record<string, string>;
} | null> {
  const object = await bucket.head(key);

  if (!object) {
    return null;
  }

  return {
    size: object.size,
    contentType: object.httpMetadata?.contentType || 'application/octet-stream',
    customMetadata: object.customMetadata,
  };
}

/**
 * Get image from R2
 */
export async function getObject(bucket: R2Bucket, key: string): Promise<R2ObjectBody | null> {
  return (await bucket.get(key)) as R2ObjectBody | null;
}

/**
 * Store object in R2
 *
 * Note: Using type assertion here due to ReadableStream type incompatibility
 * between web standards and Cloudflare Workers types
 */
export async function putObject(
  bucket: R2Bucket,
  key: string,
  data: ArrayBuffer | Uint8Array | ReadableStream,
  options?: {
    contentType?: string;
    customMetadata?: Record<string, string>;
  }
): Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await bucket.put(key, data as any, {
    httpMetadata: {
      contentType: options?.contentType,
    },
    customMetadata: options?.customMetadata,
  });
}

/**
 * Delete object from R2
 */
export async function deleteObject(bucket: R2Bucket, key: string): Promise<void> {
  await bucket.delete(key);
}

/**
 * Get original image key
 */
export function getOriginalKey(owner: string, album: string, filename: string): string {
  return buildR2Key(owner, album, filename);
}

/**
 * Get variant image key
 */
export function getVariantKey(
  owner: string,
  album: string,
  filename: string,
  variant: VariantPreset,
  format?: UrlSafeImageFormat | null,
  contentType?: string | null
): string {
  return buildR2VariantKey(owner, album, filename, variant, format, contentType);
}

/**
 * Get image data from R2 bucket
 * Returns null if image not found
 */
export async function getImageData(
  bucket: R2Bucket,
  owner: string,
  albumSlug: string,
  filename: string
): Promise<ArrayBuffer | null> {
  const key = buildR2Key(owner, albumSlug, filename);
  const object = await bucket.get(key);
  return object ? await object.arrayBuffer() : null;
}

/**
 * Extract image dimensions from R2 object
 * This is a simplified version - in production you'd use image parsing libraries
 */
export function extractImageDimensions(
  _data: ArrayBuffer
): { width: number; height: number } | null {
  // This is a placeholder - you'd need to implement actual image parsing
  // using libraries like image-size or by reading image headers
  // For now, return null to indicate dimensions not available
  return null;
}

/**
 * Delete all variants for an image (preset and custom)
 * Used when replacing an image to clean up old variants
 */
export async function deleteAllVariants(
  bucket: R2Bucket,
  owner: string,
  album: string,
  filename: string
): Promise<number> {
  let deletedCount = 0;

  // List all objects with the filename prefix (includes variants)
  const prefix = `${owner}/${album}/${filename}`;
  const listed = await bucket.list({ prefix });

  for (const obj of listed.objects) {
    // Skip the original file (no variant suffix)
    if (obj.key === `${prefix}`) {
      continue;
    }

    // Delete variant (has suffix like -w800, -thumb, -custom-*, etc.)
    await bucket.delete(obj.key);
    deletedCount++;
  }

  return deletedCount;
}

// ============================================================================
// Encryption Metadata Helpers
// ============================================================================

/**
 * Store encrypted image with metadata in R2
 * Metadata is stored in customMetadata as JSON
 */
export async function putEncryptedObject(
  bucket: R2Bucket,
  key: string,
  ciphertext: ArrayBuffer,
  metadataJson: string,
  contentType: string
): Promise<void> {
  await putObject(bucket, key, ciphertext, {
    contentType,
    customMetadata: {
      encryption: metadataJson,
    },
  });
}

/**
 * Get encrypted object with metadata from R2
 * Returns { body, metadata } or null if not found
 */
export async function getEncryptedObject(
  bucket: R2Bucket,
  key: string
): Promise<{ body: ArrayBuffer; metadata: string } | null> {
  const object = await bucket.get(key);

  if (!object) {
    return null;
  }

  const metadata = object.customMetadata?.encryption;
  if (!metadata) {
    throw new Error('Missing encryption metadata');
  }

  const body = await object.arrayBuffer();

  return { body, metadata };
}
