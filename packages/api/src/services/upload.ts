/**
 * Upload Service
 * Handles file upload processing
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import type { Env } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { ValidationError } from '@/lib/errors';
import type { LicenseMetadataInput } from '@/lib/license-metadata';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export interface UploadMetadata {
  imageId: string;
  owner: string;
  albumSlug: string;
  filename: string;
  contentType: string | null;
  stripMetadata: number;
  isEncrypted: number;
  keyVersion: number | null;
  embedLicense: number;
  licenseData?: LicenseMetadataInput;
}

export interface ProcessedFileData {
  data: ArrayBuffer | Uint8Array;
  encryptionMetadata: string | null;
}

export function validateFileSize(contentLength: string | undefined, imageId: string): void {
  if (contentLength) {
    const size = parseInt(contentLength, 10);
    if (size > MAX_FILE_SIZE) {
      throw new ValidationError('File too large', {
        maxSize: '100MB',
        receivedSize: `${Math.round(size / 1024 / 1024)}MB`,
        imageId,
      });
    }
  }
}

export async function processImageData(
  fileData: ArrayBuffer,
  metadata: UploadMetadata,
  env: Env
): Promise<ProcessedFileData> {
  let processedData: ArrayBuffer | Uint8Array = fileData;
  let encryptionMetadata: string | null = null;

  // Strip EXIF metadata if requested
  if (metadata.stripMetadata && metadata.contentType === 'image/jpeg') {
    try {
      const { stripJpegMetadata } = await import('@/lib/image-processing');
      processedData = stripJpegMetadata(fileData);
    } catch {
      // Failed to strip metadata, continue with original
    }
  }

  // Embed license metadata if requested (runs AFTER strip to avoid being stripped)
  if (metadata.embedLicense && metadata.licenseData && metadata.contentType) {
    try {
      const { embedLicenseMetadata } = await import('@/lib/license-metadata');
      processedData = embedLicenseMetadata(
        processedData,
        metadata.contentType,
        metadata.licenseData
      );
    } catch {
      // Non-fatal: continue with unmodified data
    }
  }

  // Encrypt if requested
  if (metadata.isEncrypted === 1 && metadata.keyVersion && env.ENCRYPTION_ROOT_KEY) {
    const { getTMK, generateCEK, wrapCEK, encryptImageBytes, buildEncryptionMetadata } =
      await import('@/lib/encryption');

    const tmk = await getTMK(
      metadata.owner,
      metadata.keyVersion,
      env.KV_CACHE,
      env.ENCRYPTION_ROOT_KEY
    );

    if (!tmk) {
      throw new ValidationError('Encryption key not found', {
        reason: `TMK v${metadata.keyVersion} not found for owner ${metadata.owner}`,
        imageId: metadata.imageId,
      });
    }

    const cek = generateCEK();
    const aad = { owner: metadata.owner, id: metadata.imageId, variant: null };
    const wrappedCEK = await wrapCEK(cek, tmk, aad);
    const { ciphertext, iv } = await encryptImageBytes(new Uint8Array(processedData), cek, aad);

    const encMetadata = buildEncryptionMetadata(
      iv,
      wrappedCEK,
      metadata.keyVersion,
      aad,
      metadata.contentType || 'application/octet-stream'
    );
    encryptionMetadata = JSON.stringify(encMetadata);
    processedData = ciphertext;
  }

  return { data: processedData, encryptionMetadata };
}

const MAX_UPLOAD_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function uploadToR2(
  r2Bucket: R2Bucket,
  r2Key: string,
  data: ArrayBuffer | Uint8Array,
  metadata: UploadMetadata,
  encryptionMetadata: string | null
): Promise<void> {
  const { putObject } = await import('@/lib/storage');
  const { logger } = await import('@/lib/logger');

  const customMetadata: Record<string, string> = {
    imageId: metadata.imageId,
    owner: metadata.owner,
  };

  if (encryptionMetadata) {
    customMetadata.encryption = encryptionMetadata;
  }

  const dataLength = data.byteLength;
  let lastError: Error | null = null;

  // Retry logic for R2 uploads (handles transient failures)
  for (let attempt = 1; attempt <= MAX_UPLOAD_RETRIES; attempt++) {
    try {
      // Upload to R2
      await putObject(r2Bucket, r2Key, data, {
        contentType: metadata.contentType || 'application/octet-stream',
        customMetadata,
      });

      // Verify upload succeeded by checking object exists
      const verification = await r2Bucket.head(r2Key);

      if (!verification) {
        throw new Error(`Upload verification failed: object ${r2Key} not found in R2 after upload`);
      }

      // Verify size matches (detects corruption)
      if (verification.size !== dataLength) {
        throw new Error(
          `Upload size mismatch for ${r2Key}: expected ${dataLength} bytes, got ${verification.size} bytes`
        );
      }

      // Success! Log and return
      logger.info('R2 upload verified successfully', {
        imageId: metadata.imageId,
        r2Key,
        size: dataLength,
        attempt,
      });
      return;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      logger.warn('R2 upload attempt failed', {
        imageId: metadata.imageId,
        r2Key,
        attempt,
        maxRetries: MAX_UPLOAD_RETRIES,
        error: lastError.message,
      });

      // If this was the last attempt, don't sleep
      if (attempt === MAX_UPLOAD_RETRIES) {
        break;
      }

      // Exponential backoff: wait longer on each retry
      await sleep(RETRY_DELAY_MS * attempt);
    }
  }

  // All retries exhausted
  logger.error('R2 upload failed after all retries', {
    imageId: metadata.imageId,
    r2Key,
    attempts: MAX_UPLOAD_RETRIES,
    error: lastError?.message,
  });

  throw new ValidationError('Failed to upload image to storage after multiple attempts', {
    imageId: metadata.imageId,
    attempts: MAX_UPLOAD_RETRIES,
    reason: lastError?.message,
  });
}

export async function markImageAsUploaded(
  db: Database,
  imageId: string,
  env: Env,
  owner: string
): Promise<void> {
  const { markImageAsUploaded: markUploaded } = await import('@/services/images');
  await markUploaded(db, imageId, env, owner);
}
