/**
 * Pixelflare CDN - Image Service
 *
 * Re-exports all image service functions
 */

export { buildFtsQuery, imageToResource } from './utils';
export { listImages, getImageById, getImage, getImagesBatch } from './queries';
export {
  createImage,
  markImageAsUploaded,
  claimUploadToken,
  releaseUploadToken,
  updateImage,
  deleteImage,
  restoreImage,
  requestVariants,
  replaceImage,
} from './mutations';
export {
  hardDeleteImage,
  cleanupOldDeletedImages,
  cleanupOrphanedUploads,
  checkStorageConsistency,
} from './cleanup';
