/**
 * PixelFlare CDN - R2 Storage Utilities
 *
 * Functions for interacting with Cloudflare R2 storage.
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import { buildR2Key, buildR2VariantKey } from '@pixflare/shared/urls';
import type { VariantPreset } from '@pixflare/shared/constants';

/**
 * Generate a signed PUT URL for R2 upload
 */
export async function generateSignedUploadUrl(
  bucket: R2Bucket,
  key: string,
  expiresIn: number = 3600 // 1 hour
): Promise<{ url: string; expiresAt: string }> {
  const object = bucket.get(key);

  // For R2, we use the HTTPMetadata options to create a presigned URL
  // Note: As of now, R2 doesn't have direct presigned URL support like S3
  // We'll use a workaround by creating a custom signed URL using Worker routing
  // In production, you'd implement this with proper signing

  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  // This is a placeholder - in real implementation, you'd create a signed URL
  // or use a separate upload endpoint that validates the token
  const uploadToken = await generateUploadToken(key, expiresIn);
  const url = `https://upload.example.com/${key}?token=${uploadToken}`;

  return { url, expiresAt };
}

/**
 * Generate an upload token (simplified version)
 * In production, this should be a JWT or similar signed token
 */
async function generateUploadToken(key: string, expiresIn: number): Promise<string> {
  const payload = JSON.stringify({
    key,
    exp: Date.now() + expiresIn * 1000,
  });

  return btoa(payload);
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
  data: ArrayBuffer
): Promise<{ width: number; height: number } | null> {
  // This is a placeholder - you'd need to implement actual image parsing
  // using libraries like image-size or by reading image headers
  // For now, return null to indicate dimensions not available
  return null;
}
