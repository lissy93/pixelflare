/**
 * Pixelflare CDN - Upload Router
 *
 * Handles direct file uploads via signed URLs
 * Route: PUT /v1/upload/:id
 */

import { getDb } from '@/lib/db';
import { UnauthorizedError, NotFoundError, ValidationError } from '@/lib/errors';
import { createRouter } from '@/lib/router';
import { getLogger } from '@/middleware/logging';
import { getImageById } from '@/services/images';

export const uploadRouter = createRouter();

/**
 * Upload file to storage
 * This endpoint is called by the client after receiving a signed upload URL
 * from POST /v1/images
 */
uploadRouter.put('/:id', async (c) => {
  const logger = getLogger(c);
  const imageId = c.req.param('id');
  const auth = c.get('auth'); // Now available from auth middleware

  try {
    // Verify upload token
    const token = c.req.query('token');
    if (!token) {
      throw new UnauthorizedError('Missing upload token');
    }

    const { verifyUploadToken } = await import('@/lib/storage');
    const isValid = await verifyUploadToken(token, imageId, c.env.UPLOAD_TOKEN_SECRET);
    if (!isValid) {
      throw new UnauthorizedError('Invalid or expired upload token');
    }

    // Get image record
    const db = getDb(c.env.DB);
    const imageRecord = await getImageById(db, imageId);
    if (!imageRecord) {
      throw new NotFoundError('Image not found quite yet');
    }

    // Security: Verify authenticated user owns this image
    if (imageRecord.owner !== auth.owner) {
      logger.warn('Upload attempt for image owned by different user', {
        imageId,
        imageOwner: imageRecord.owner,
        requestOwner: auth.owner,
      });
      throw new UnauthorizedError('You do not have permission to upload to this image');
    }

    // Get file data
    const fileData = await c.req.arrayBuffer();
    if (!fileData || fileData.byteLength === 0) {
      throw new ValidationError('No file data provided', {
        imageId,
        receivedBytes: fileData?.byteLength || 0,
      });
    }

    // Import upload services
    const {
      validateFileSize,
      processImageData,
      uploadToR2,
      markImageAsUploaded: markUploaded,
    } = await import('@/services/upload');

    // Validate file size
    validateFileSize(c.req.header('content-length'), imageId);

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
            c.env.DB,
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
    if (
      error instanceof UnauthorizedError ||
      error instanceof NotFoundError ||
      error instanceof ValidationError
    ) {
      throw error;
    }

    logger.error('Unexpected upload error', error, { imageId });
    throw new ValidationError('Upload failed', {
      reason: error instanceof Error ? error.message : 'Unknown error',
      imageId,
    });
  }
});
