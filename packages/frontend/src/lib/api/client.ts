/**
 * API Client - Centralized HTTP client for backend communication
 *
 * This is the main entry point for all API operations. Individual API
 * categories are organized into separate modules for better maintainability.
 */

// Re-export configuration
export { API_BASE_URL, DEFAULT_TIMEOUT, DEFAULT_HEADERS } from './config';

// Re-export health endpoints
export { checkHealth } from './operations/health';

// Re-export image endpoints
export {
  listImages,
  createImage,
  getImage,
  getImagesBatch,
  getImageAI,
  analyzeImageAI,
  updateImage,
  replaceImage,
  deleteImage,
  restoreImage,
  permanentlyDeleteImage,
  generateVariants,
  getImageVariants,
  deleteVariant,
  invalidateVariantCache,
  regenerateVariant,
  uploadImageFile,
  completeImageUpload,
} from './operations/images';

// Re-export favourites endpoints
export { addFavourite, removeFavourite, listFavourites } from './operations/favourites';

// Re-export album endpoints
export { listAlbums, createAlbum, getAlbum, updateAlbum, deleteAlbum } from './operations/albums';

// Re-export tag endpoints
export { listTags, createTag, getTag, updateTag, deleteTag } from './operations/tags';

// Re-export API key endpoints
export { listApiKeys, createApiKey, revokeApiKey } from './operations/keys';

// Re-export auth endpoints
export { checkAuth, getUserInfo, type UserInfo } from './operations/auth';

// Re-export analytics endpoints
export {
  getUserUsageStats,
  getUserUsageStatsSimple,
  getImageStats,
  getImageStatsBatch,
  getImageFlows,
  getUsageLimits,
  getReferrerTimeline,
  getCountryTimeline,
  type ImageFlowData,
  type ReferrerTimelineData,
  type CountryTimelineData,
} from './operations/analytics';

// Re-export backup endpoints
export {
  getBackupConfig,
  createBackupConfig,
  updateBackupConfig,
  deleteBackupConfig,
  testBackupConnection,
  triggerBackupSync,
  getBackupStats,
} from './operations/backup';

// Re-export audit log endpoints
export {
  listAuditLogs,
  getAuditLogStats,
  getAuditLogTimeline,
  checkAuditLogStatus,
  downloadAuditLogCsv,
} from './operations/audit-logs';

// Re-export status endpoints
export { getSystemStatus, getDetailedSystemStatus } from './operations/status';

// Re-export settings endpoints
export { getUserSettings, updateUserSettings } from './operations/settings';

// Re-export custom domain endpoints
export {
  getCustomDomain,
  createCustomDomain,
  verifyCustomDomain,
  deleteCustomDomain,
} from './operations/custom-domain';

// Re-export encryption endpoints
export {
  getEncryptionStatus,
  enableEncryption,
  rotateEncryptionKey,
  exportKeyBundle,
  generateImageToken,
} from './operations/encryption';

// Re-export profile endpoints
export { getProfile, updateProfile } from './operations/profile';

// Re-export user endpoints
export { bulkDeleteImages, deleteAccount } from './operations/user';

// Re-export billing endpoints
export {
  getSubscription,
  getBillingPlans,
  createCheckoutSession,
  createPortalSession,
} from './operations/billing';

// Re-export public profile endpoints
export {
  getPublicProfile,
  listPublicAlbums,
  getPublicAlbum,
  listPublicImages,
  getPublicImage,
} from './operations/public-profile';

// Re-export webhook endpoints
export {
  listWebhooks,
  createWebhook,
  getWebhook,
  updateWebhook,
  deleteWebhook,
  testWebhook,
  listWebhookDeliveries,
} from './operations/webhooks';

// Re-export custom license endpoints
export {
  listCustomLicenses,
  createCustomLicense,
  updateCustomLicense,
  deleteCustomLicense,
} from './operations/licenses';
