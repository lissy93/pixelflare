/**
 * Upload Service
 * Handles file upload processing
 */

import type { R2Bucket } from '@cloudflare/workers-types';
import type { Env } from '@pixflare/shared/types';
import type { Database } from '@/lib/db';
import { ValidationError } from '@/lib/errors';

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
}

export interface ProcessedFileData {
  data: ArrayBuffer | Uint8Array;
  encryptionMetadata: string | null;
}

export async function validateFileSize(
  contentLength: string | undefined,
  imageId: string
): Promise<void> {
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

  // Encrypt if requested
  if (metadata.isEncrypted === 1 && metadata.keyVersion && env.ENCRYPTION_ROOT_KEY) {
    const { getTMK, generateCEK, wrapCEK, encryptImageBytes, buildEncryptionMetadata } =
      await import('@/lib/encryption');

    const tmk = await getTMK(
      metadata.owner,
      metadata.keyVersion,
      env.KV_CACHE as any,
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

export async function uploadToR2(
  r2Bucket: R2Bucket,
  r2Key: string,
  data: ArrayBuffer | Uint8Array,
  metadata: UploadMetadata,
  encryptionMetadata: string | null
): Promise<void> {
  const { putObject } = await import('@/lib/storage');

  const customMetadata: Record<string, string> = {
    imageId: metadata.imageId,
    owner: metadata.owner,
  };

  if (encryptionMetadata) {
    customMetadata.encryption = encryptionMetadata;
  }

  await putObject(r2Bucket, r2Key, data, {
    contentType: metadata.contentType || 'application/octet-stream',
    customMetadata,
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
