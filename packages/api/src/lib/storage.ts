/**
 * PixelFlare CDN - R2 Storage Utilities
 *
 * Functions for interacting with Cloudflare R2 storage.
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import type { VariantPreset } from '@pixflare/config';
import { PRESIGNED_URL_EXPIRATION_SECONDS } from '@pixflare/config';

/**
 * Generate a signed PUT URL for R2 upload
 * Returns a URL that the client can use to upload directly to R2 via our upload endpoint
 */

export async function generateSignedUploadUrl(
  imageId: string,
  apiHost: string,
  expiresIn: number = PRESIGNED_URL_EXPIRATION_SECONDS
): Promise<{ url: string; expiresAt: string }> {
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  // Generate a secure upload token
  const uploadToken = await generateUploadToken(imageId, expiresAt);

  // Ensure apiHost has a protocol
  const hostWithProtocol = apiHost.startsWith('http') ? apiHost : `http://${apiHost}`;

  // Return URL pointing to our upload endpoint
  const url = `${hostWithProtocol}/v1/upload/${imageId}?token=${uploadToken}`;

  return { url, expiresAt };
}

/**
 * Generate an upload token (simplified version)
 * In production, this should be a JWT or use crypto.subtle for HMAC signing
 */
async function generateUploadToken(imageId: string, expiresAt: string): Promise<string> {
  const payload = JSON.stringify({
    imageId,
    expiresAt,
  });

  // In production, this should be properly signed with a secret key
  // For now, we'll use base64 encoding as a placeholder
  return btoa(payload);
}

/**
 * Verify upload token
 */
export function verifyUploadToken(token: string, imageId: string): boolean {
  try {
    const payload = JSON.parse(atob(token));

    // Check if token is for the correct image
    if (payload.imageId !== imageId) {
      return false;
    }

    // Check if token has expired
    const expiresAt = new Date(payload.expiresAt);
    if (expiresAt < new Date()) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Check if an object exists in R2
 */
export async function objectExists(
  bucket: R2Bucket,
  key: string
): Promise<boolean> {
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
export async function getObject(
  bucket: R2Bucket,
  key: string
): Promise<R2ObjectBody | null> {
  return await bucket.get(key);
}

/**
 * Store object in R2
 */
export async function putObject(
  bucket: R2Bucket,
  key: string,
  data: ArrayBuffer | ReadableStream,
  options?: {
    contentType?: string;
    customMetadata?: Record<string, string>;
  }
): Promise<void> {
  await bucket.put(key, data, {
    httpMetadata: {
      contentType: options?.contentType,
    },
    customMetadata: options?.customMetadata,
  });
}

/**
 * Delete object from R2
 */
export async function deleteObject(
  bucket: R2Bucket,
  key: string
): Promise<void> {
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
  variant: VariantPreset
): string {
  return buildR2VariantKey(owner, album, filename, variant);
}

/**
 * Extract image dimensions from R2 object
 * This is a simplified version - in production you'd use image parsing libraries
 */
export async function extractImageDimensions(
  _data: ArrayBuffer
): Promise<{ width: number; height: number } | null> {
  // This is a placeholder - you'd need to implement actual image parsing
  // using libraries like image-size or by reading image headers
  // For now, return null to indicate dimensions not available
  return null;
}
