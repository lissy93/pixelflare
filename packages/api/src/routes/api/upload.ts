/**
 * Pixelflare CDN - Upload Router
 *
 * Handles direct file uploads via signed URLs
 * Route: PUT /v1/upload/:id
 * The signed URL is the only credential, so this runs before auth
 */

import { ConflictError, UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { getLogger } from '@/middleware/logging';
import { claimUploadToken, getImageById, releaseUploadToken } from '@/services/images';

export const uploadRouter = createRouter();

/**
 * Upload file to storage
 * This endpoint is called by the client after receiving a signed upload URL
 * from POST /v1/images or POST /v1/images/:id/replace
 */
uploadRouter.put('/:id', async (c) => {
  const logger = getLogger(c);
  const imageId = c.req.param('id');
  const db = c.get('db');
  let claimedTokenId: string | undefined;

  try {
    // Verify upload token
    const token = c.req.query('token');
    if (!token) {
      throw new UnauthorizedError('Missing upload token');
    }

    const { verifyUploadToken } = await import('@/lib/storage');
    const tokenId = await verifyUploadToken(token, imageId, c.env.UPLOAD_TOKEN_SECRET);
    if (!tokenId) {
      throw new UnauthorizedError('Invalid or expired upload token');
    }

    // Get image record
    const imageRecord = await getImageById(db, imageId);
    if (!imageRecord) {
      throw new NotFoundError('Image not found quite yet');
    }

    // Import upload services
    const {
      validateFileSize,
      processImageData,
      uploadToR2,
      markImageAsUploaded: markUploaded,
    } = await import('@/services/upload');

    // Check the header's size first, so a huge upload is refused before it's read
    validateFileSize(c.req.header('content-length'), imageId);

    // Claim the URL before reading the body, so it can only write one file
    const claim = await claimUploadToken(db, imageRecord, tokenId);
    if (claim === 'done') {
      // repeating a finished upload, like a retry, succeeds without writing
      return c.json({ success: true, message: 'File already uploaded', imageId }, 200);
    }
    if (claim === 'taken') {
      throw new ConflictError('This upload URL has already been used or replaced');
    }
    claimedTokenId = tokenId;

    // Get file data
    const fileData = await c.req.arrayBuffer();
    if (!fileData || fileData.byteLength === 0) {
      throw new ValidationError('No file data provided', {
        imageId,
        receivedBytes: fileData?.byteLength || 0,
      });
    }

    // Check the body's size too, as the header can be missing or wrong
    validateFileSize(String(fileData.byteLength), imageId);

    // Prepare metadata
    const metadata: import('@/services/upload').UploadMetadata = {
      imageId: imageRecord.id,
      owner: imageRecord.owner,
      albumSlug: imageRecord.album_slug,
      filename: imageRecord.filename,
      contentType: imageRecord.content_type,
      stripMetadata: imageRecord.strip_metadata,
      isEncrypted: imageRecord.is_encrypted,
      keyVersion: imageRecord.key_version,
      embedLicense: imageRecord.embed_license ?? 0,
    };

    // Resolve license data for embedding if requested
    if (metadata.embedLicense && imageRecord.license && imageRecord.license !== 'none') {
      try {
        const { resolveLicenseMetadata } = await import('@/lib/license-metadata');
        const { isCustomLicenseKey, parseCustomLicenseId } = await import('@pixflare/config');

        if (isCustomLicenseKey(imageRecord.license)) {
          const { resolveCustomLicense } = await import('@/services/licenses');
          const customLicense = await resolveCustomLicense(
            db,
            imageRecord.owner,
            parseCustomLicenseId(imageRecord.license)
          );
          if (customLicense) {
            metadata.licenseData = resolveLicenseMetadata(null, customLicense) || undefined;
          }
        } else {
          metadata.licenseData = resolveLicenseMetadata(imageRecord.license) || undefined;
        }
      } catch (err) {
        logger.warn('Failed to resolve license data for embedding', {
          imageId: imageRecord.id,
          license: imageRecord.license,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    // Process image data (encryption, metadata stripping, license embedding)
    const { data: processedData, encryptionMetadata } = await processImageData(
      fileData,
      metadata,
      c.env
    );

    // Verify R2 bucket is configured
    if (!c.env.R2_BUCKET) {
      throw new ValidationError('Storage not configured', { reason: 'R2_BUCKET binding missing' });
    }

    // Build R2 key
    const { buildR2Key } = await import('@pixflare/shared/urls');
    const r2Key = buildR2Key(imageRecord.owner, imageRecord.album_slug, imageRecord.filename);

    // Delete existing variants before uploading (for image replacement)
    // This ensures old variants are purged when replacing an image
    const { deleteAllVariants } = await import('@/lib/storage');
    const deletedCount = await deleteAllVariants(
      c.env.R2_BUCKET,
      imageRecord.owner,
      imageRecord.album_slug,
      imageRecord.filename
    );
    if (deletedCount > 0) {
      logger.debug('Deleted existing variants', { imageId, count: deletedCount });
    }

    logger.debug('Uploading to R2', {
      imageId,
      r2Key,
      size: processedData.byteLength,
      encrypted: !!encryptionMetadata,
    });

    // Critical: If R2 upload fails, rollback database record to prevent orphaned entries
    try {
      await uploadToR2(c.env.R2_BUCKET, r2Key, processedData, metadata, encryptionMetadata);
      logger.info('Successfully uploaded to R2', {
        imageId,
        r2Key,
        size: processedData.byteLength,
      });
    } catch (uploadError) {
      // R2 upload failed - delete database record to maintain consistency
      logger.error('R2 upload failed, rolling back database record', uploadError, { imageId });

      const { images: imagesTable, imageTags } = await import('@database');
      const { eq } = await import('drizzle-orm');

      try {
        // Delete image tags first (foreign key constraint)
        await db.delete(imageTags).where(eq(imageTags.image_id, imageId));
        // Delete image record
        await db.delete(imagesTable).where(eq(imagesTable.id, imageId));
        logger.info('Successfully rolled back database record', { imageId });
      } catch (rollbackError) {
        // Rollback failed - log critical error for manual intervention
        logger.error(
          'CRITICAL: Failed to rollback database after R2 upload failure',
          rollbackError,
          {
            imageId,
            owner: imageRecord.owner,
            filename: imageRecord.filename,
          }
        );
      }

      // Re-throw original upload error
      throw uploadError;
    }

    // Mark image as uploaded (sets uploaded=1, triggers variant generation)
    await markUploaded(db, imageId, c.env, imageRecord.owner);

    return c.json({ success: true, message: 'File uploaded successfully', imageId }, 200);
  } catch (error) {
    // Give the URL back so the client can retry, unless the record was deleted
    if (claimedTokenId) {
      try {
        await releaseUploadToken(db, imageId, claimedTokenId);
      } catch (releaseError) {
        logger.warn('Failed to release upload token', { imageId, error: releaseError });
      }
    }

    if (
      error instanceof UnauthorizedError ||
      error instanceof ConflictError ||
      error instanceof NotFoundError ||
      error instanceof ValidationError
    ) {
      throw error;
    }

    logger.error('Unexpected upload error', error, { imageId });
    throw new ValidationError('Upload failed. Please try again.', { imageId });
  }
});
