/**
 * Pixelflare CDN - Shared TypeScript Types
 *
 * Type definitions used across API and frontend packages.
 */
import type {
  R2Bucket,
  D1Database,
  KVNamespace,
  Queue,
  Ai,
  VectorizeIndex,
} from '@cloudflare/workers-types';
import type {
  VariantPreset,
  AcceptedImageType,
  ExpirationKey,
  LicenseKey,
  VisibilityKey,
} from '@pixflare/config';

// Re-export config types for convenience
export type { ExpirationKey, LicenseKey, VisibilityKey, VariantPreset, AcceptedImageType };

// ============================================================================
// Database Models (from Drizzle schema)
// ============================================================================

// Re-export database types from database package
export type {
  User,
  NewUser,
  Album,
  NewAlbum,
  Image,
  NewImage,
  ImageWithBooleans,
  Tag,
  NewTag,
  ImageTag,
  NewImageTag,
  ApiKey,
  NewApiKey,
  Favourite,
  NewFavourite,
  ImageAlias,
  NewImageAlias,
  UserBackupConfig,
  NewUserBackupConfig,
} from '@pixflare/database/schema';

// ============================================================================
// API Resource Types (JSON response shapes)
// ============================================================================

export interface ImageResource {
  id: string;
  owner: string;
  filename: string;
  album: string;
  tags: string[];
  urls: {
    default: string;
    variants: Record<string, string>;
    original: string; // r2:// protocol
  };
  upload: {
    upload_url: string;
    expires_at: string;
  } | null;
  info: {
    content_type: string | null;
    size_bytes: number | null;
    width: number | null;
    height: number | null;
  };
  status: {
    uploaded: boolean;
    deleted_at: string | null;
    variants_ready: VariantPreset[];
    is_encrypted: boolean;
  };
  alt: string | null;
  nsfw: boolean;
  license: string;
  visibility: 'public' | 'private' | 'unlisted';
  permission: 'public' | 'private' | 'inherit';
  expiration_date: string | null;
  is_private: boolean;
  is_favourited: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlbumResource {
  album: string;
  title: string;
  description: string | null;
  permission: 'public' | 'private';
  count: number;
  created_at: string;
  updated_at: string;
  cover_url?: string | null; // Optional cover image
}

export interface TagResource {
  tag: string;
  description?: string | null;
  color?: string | null;
  count: number;
  created_at?: string;
  updated_at?: string;
}

export interface ProfileResource {
  owner: string;
  name: string | null;
  profile_picture: string | null;
  bio: string | null;
  website: string | null;
  github: string | null;
  profile_visibility: 'public' | 'private';
}

export interface UpdateProfileRequest {
  name?: string | null;
  profile_picture?: string | null;
  bio?: string | null;
  website?: string | null;
  github?: string | null;
  profile_visibility?: 'public' | 'private' | null;
}

export interface PublicProfileResource {
  owner: string;
  name: string | null;
  profile_picture: string | null;
  bio: string | null;
  website: string | null;
  github: string | null;
  public_albums_count: number;
  public_images_count: number;
}

export interface ApiKeyResource {
  key_id: string;
  key?: string; // Only present on creation
  name: string | null;
  scopes: string[];
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  allowed_ips: string[] | null;
}

export interface UsageStatsResource {
  enabled: boolean; // Whether analytics is enabled
  period: {
    start: string; // ISO date
    end: string; // ISO date
    days: number;
  };
  storage: {
    total_images: number;
    total_bytes: number;
    by_day?: Array<{ date: string; images: number; bytes: number }>;
  };
  bandwidth: {
    total_bytes: number;
    by_day?: Array<{ date: string; bytes: number }>;
    by_variant_by_day?: Array<{ date: string; variant: string; bytes: number }>;
    by_format_by_day?: Array<{ date: string; format: string; bytes: number }>;
  };
  requests: {
    total_count: number;
    by_day?: Array<{ date: string; count: number }>;
    by_variant_by_day?: Array<{ date: string; variant: string; count: number }>;
    by_format_by_day?: Array<{ date: string; format: string; count: number }>;
    by_format?: Record<string, number>; // format -> request count
    by_country?: Record<string, number>; // ISO country code -> request count
    by_referrer?: Array<{ referrer: string; count: number; bandwidth_bytes?: number }>; // Top referrers
  };
  image_flow?: Array<{
    owner: string;
    album_slug: string;
    filename: string;
    image_id: string;
    variant: string;
    requests: number;
  }>;
}

export interface ImageStatsResource {
  enabled: boolean;
  image_id: string;
  period: {
    start: string;
    end: string;
    days: number;
  };
  bandwidth: {
    total_bytes: number;
    by_variant: Record<string, number>; // variant -> bytes
    by_format: Record<string, number>; // format -> bytes
    by_day?: Array<{ date: string; bytes: number }>;
  };
  requests: {
    total_count: number;
    by_variant: Record<string, number>; // variant -> count
    by_format: Record<string, number>; // format -> count
    by_country?: Record<string, number>; // country code -> count
    by_referrer?: Array<{ referrer: string; count: number; bandwidth_bytes?: number }>; // Top referrers
    by_day?: Array<{ date: string; count: number }>;
  };
}

// ============================================================================
// API Request/Response Types
// ============================================================================

// Health endpoint
export interface HealthResponse {
  status: 'ok' | 'error';
  time: string;
  owner_scope_valid?: boolean;
}

// Status endpoint - dependency health
export interface DependencyStatus {
  ok: boolean;
  latency_ms?: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface ScheduledJobInfo {
  name: string;
  enabled: boolean;
  schedule: string;
  description: string;
}

export interface BindingInfo {
  database?: string;
  storage_bucket?: string;
  cache_namespace?: string;
  variant_queue?: string;
  backup_queue?: string;
  analytics?: string;
  vectorize_index?: string;
}

export interface StatusResponse {
  status: 'ok' | 'degraded' | 'error';
  timestamp: string;
  app: {
    name: string;
    version: string;
    environment: string;
  };
  features: {
    ai_classification: boolean;
    nsfw_detection: boolean;
    vectorize_search: boolean;
    realtime_analytics: boolean;
    batch_analytics: boolean;
    audit_logs: boolean;
    usage_limits: boolean;
    backup: boolean;
    cloudflare_access: boolean;
    turnstile_captcha: boolean;
  };
  dependencies: {
    database: DependencyStatus;
    storage: DependencyStatus;
    cache: DependencyStatus;
    analytics?: DependencyStatus;
    ai?: DependencyStatus;
    vectorize?: DependencyStatus;
    queues?: DependencyStatus;
    turnstile?: DependencyStatus;
    pages?: DependencyStatus;
  };
}

export interface DetailedStatusResponse extends StatusResponse {
  system: {
    migration_version: string;
    resource_counts: {
      images: number;
      albums: number;
      users: number;
    };
    scheduled_jobs: ScheduledJobInfo[];
    bindings: BindingInfo;
  };
  request: {
    colo: string;
    country: string;
    request_id: string;
    asn?: string;
    asOrganization?: string;
    httpProtocol?: string;
    tlsVersion?: string;
  };
}

// /me endpoint - user identity and authentication status
export interface MeResponse {
  authenticated: boolean;
  owner: string;
  email?: string;
  name?: string;
  provider?: string; // e.g., 'GitHub', 'Google', 'Microsoft', 'Azure AD'
  geo?: string; // ISO country code
  authMode: 'cloudflare-access' | 'authjs' | 'no-auth' | 'mock';
}

// User settings - appearance, accessibility, and upload defaults

// Valid theme values (must match API schema)
export type ThemeSetting =
  | 'auto'
  | 'light'
  | 'dark'
  | 'dracula'
  | 'night'
  | 'winter'
  | 'synthwave'
  | 'valentine'
  | 'aqua'
  | 'lofi'
  | 'dim'
  | 'pastel'
  | 'business'
  | 'nord'
  | 'sunset'
  | 'fantasy'
  | 'cupcake'
  | 'emerald';

// Valid language codes (must match API schema)
export type LanguageSetting =
  | 'en'
  | 'es'
  | 'fr'
  | 'zh'
  | 'hi'
  | 'ar'
  | 'pt'
  | 'de'
  | 'id'
  | 'ru'
  | 'ko'
  | 'it';

// Image view mode (for image detail page)
export type ViewMode = 'regular' | 'expanded';

// URL format for embed codes
export type UrlFormat = 'full' | 'short';

export interface AccessibilitySettings {
  reduceMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  dyslexiaFont: boolean;
  underlineLinks: boolean;
  enhancedFocus: boolean;
  reducedTransparency: boolean;
  touchTargets: boolean;
}

export interface UploadDefaults {
  license?: LicenseKey;
  album?: string;
  stripMetadata: boolean;
  preserveExtension: boolean;
  visibility: VisibilityKey;
  expiration?: ExpirationKey;
  embedLicense?: boolean;
}

export interface UserSettings {
  owner: string;
  theme: ThemeSetting;
  language: LanguageSetting;
  accessibility: AccessibilitySettings;
  upload: UploadDefaults;
  image_view_mode: ViewMode;
  embed_url_format: UrlFormat;
  embed_use_custom_domain: boolean;
  embed_enabled_formats: string[];
  created_at: string;
  updated_at: string;
}

export interface SavedCustomVariant {
  id: string;
  name: string;
  params: Record<string, string | number | Record<string, number>>;
  created_at: string;
  updated_at: string;
}

export interface UserSettingsResponse {
  theme: ThemeSetting;
  language: LanguageSetting;
  accessibility: AccessibilitySettings;
  upload: UploadDefaults;
  image_view_mode: ViewMode;
  embed_url_format: UrlFormat;
  embed_use_custom_domain: boolean;
  embed_enabled_formats: string[];
  saved_custom_variants: SavedCustomVariant[];
}

export interface UpdateUserSettingsRequest extends Partial<UserSettingsResponse> {
  saved_custom_variant?: {
    name: string;
    params: Record<string, string | number | Record<string, number>>;
  };
  delete_variant_id?: string;
  update_variant?: {
    id: string;
    name: string;
  };
}

// ============================================================================
// Custom License Types
// ============================================================================

export interface CustomLicenseResource {
  id: string;
  name: string;
  spdx_identifier: string | null;
  copyright_notice: string | null;
  author: string | null;
  attribution_required: boolean;
  commercial_use: boolean;
  derivatives_allowed: boolean;
  share_alike: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomLicenseRequest {
  name: string;
  spdx_identifier?: string;
  copyright_notice?: string;
  author?: string;
  attribution_required?: boolean;
  commercial_use?: boolean;
  derivatives_allowed?: boolean;
  share_alike?: boolean;
}

export interface UpdateCustomLicenseRequest {
  name?: string;
  spdx_identifier?: string | null;
  copyright_notice?: string | null;
  author?: string | null;
  attribution_required?: boolean;
  commercial_use?: boolean;
  derivatives_allowed?: boolean;
  share_alike?: boolean;
}

// Paginated list responses
export interface PaginatedResponse<T> {
  data: T[];
  next_cursor: string | null;
}

// Image creation request
export interface CreateImageRequest {
  filename: string;
  album?: string;
  tags?: string[];
  strip_metadata?: boolean;
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: string; // Expiration key from config (will be converted to expiration_date)
  encrypt?: boolean; // Whether to encrypt this image at rest
  embed_license?: boolean; // Whether to embed license in file metadata
  turnstile_token?: string;
  // Client-provided metadata (extracted in browser)
  width?: number;
  height?: number;
  size_bytes?: number;
  content_type?: string;
}

// Image update request
export interface UpdateImageRequest {
  filename?: string;
  album?: string;
  tags?: string[];
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: string; // Expiration key from config
  is_private?: boolean;
  embed_license?: boolean;
}

// Image replacement request
export interface ReplaceImageRequest {
  // New file metadata
  content_type?: string;
  size_bytes?: number;
  width?: number;
  height?: number;
  // Optional metadata updates
  tags?: string[];
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: string;
}

// Variant generation request
export interface GenerateVariantsRequest {
  variants: VariantPreset[];
}

// Album creation request
export interface CreateAlbumRequest {
  album: string;
  title: string;
  description?: string;
  permission?: 'public' | 'private';
}

// Album update request
export interface UpdateAlbumRequest {
  title?: string;
  description?: string;
  permission?: 'public' | 'private';
}

// Tag creation/update requests
export interface CreateTagRequest {
  tag: string;
  description?: string;
  color?: string;
}

export interface UpdateTagRequest {
  description?: string;
  color?: string;
}

// API key creation request
export interface CreateApiKeyRequest {
  scopes: ApiKeyScope[];
  name?: string;
  expires_in_days?: number;
  allowed_ips?: string[];
}

// API key scopes
export type ApiKeyScope = 'read' | 'write' | 'delete';

// S3 backup configuration (API resource)
export interface BackupConfigResource {
  enabled: boolean;
  s3_endpoint: string;
  s3_region: string;
  s3_bucket: string;
  s3_path_prefix: string;
  s3_access_key_id: string; // Not hashed - only returned on GET (decrypted from KV)
  last_tested_at: string | null;
  test_status: 'success' | 'failed' | null;
  last_sync_at: string | null;
  created_at: string;
  updated_at: string;
}

// S3 backup configuration (create/update request)
export interface CreateBackupConfigRequest {
  enabled: boolean;
  s3_endpoint: string;
  s3_region: string;
  s3_bucket: string;
  s3_path_prefix?: string;
  s3_access_key_id: string;
  s3_secret_access_key: string; // Never returned, only accepted
}

export interface UpdateBackupConfigRequest {
  enabled?: boolean;
  s3_endpoint?: string;
  s3_region?: string;
  s3_bucket?: string;
  s3_path_prefix?: string;
  s3_access_key_id?: string;
  s3_secret_access_key?: string;
}

// S3 backup test result
export interface BackupTestResult {
  success: boolean;
  message: string;
  tested_at: string;
}

// S3 backup sync stats
export interface BackupStatsResource {
  total_images: number;
  pending: number;
  syncing: number;
  synced: number;
  failed: number;
  last_sync_at: string | null;
}

// Backup status types
export type BackupStatus = 'pending' | 'syncing' | 'synced' | 'failed';

// ============================================================================
// Custom Domain Types
// ============================================================================

export type CustomDomainStatus = 'pending' | 'active' | 'blocked' | 'error';
export type CustomDomainVerificationMethod = 'txt' | 'http';

export interface CustomDomainResource {
  id: string;
  hostname: string;
  status: CustomDomainStatus;
  verification_method?: CustomDomainVerificationMethod;
  cname_target?: string;
  txt_name?: string;
  txt_value?: string;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomDomainRequest {
  hostname: string;
}

export interface UpdateCustomDomainRequest {
  hostname: string;
}

// ============================================================================
// Query Parameters
// ============================================================================

export interface ListImagesParams {
  limit?: number;
  cursor?: string;
  album?: string;
  tag?: string | string[]; // Support single tag or array of tags
  include_deleted?: boolean;
  is_favourited?: boolean;
  search?: string;
  sort?: 'relevance' | 'recent' | 'bytes' | 'requests';
  offset?: number; // Offset-based pagination (used with sort=requests)
  dateFrom?: string; // ISO date string (YYYY-MM-DD)
  dateTo?: string; // ISO date string (YYYY-MM-DD)
  include_metadata?: boolean; // If false, skip loading tags and favourite status (default: true)
}

// ============================================================================
// Cloudflare Access JWT Claims & Identity
// ============================================================================

export interface CloudflareAccessIdentity {
  id: string;
  name: string;
  email: string;
  groups?: Array<{ id: string; name: string; email: string }>;
  idp?: {
    id: string;
    type: string; // e.g., 'github', 'google', 'onetimepin', 'azureAD'
  };
  geo?: {
    country: string;
  };
  user_uuid?: string;
  account_id?: string;
  ip?: string;
  auth_status?: string;
  common_name?: string;
  service_token_id?: string;
  service_token_status?: boolean;
  is_warp?: boolean;
  is_gateway?: boolean;
  version?: number;
  device_sessions?: Record<string, unknown>;
  iat?: number;
}

export interface AccessJwtClaims {
  aud: string[];
  email: string;
  sub: string; // User ID
  iss: string;
  iat: number;
  exp: number;
  nbf?: number; // Not before (optional)
  custom?: {
    username?: string;
    name?: string;
  };
  // Cloudflare Access identity provider fields
  idp?: string; // Identity provider ID (internal CF identifier, not user-friendly)
  identity_nonce?: string; // Nonce for the identity verification
  type?: string; // Token type (e.g., 'app')
  // The actual provider name comes from the 'iss' (issuer) or email domain
}

// ============================================================================
// Worker Environment Bindings
// ============================================================================

export interface AnalyticsEngineDataset {
  writeDataPoint(data: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}

export interface Env {
  // Bindings
  R2_BUCKET: R2Bucket;
  DB: D1Database;
  KV_CACHE: KVNamespace;
  VARIANT_QUEUE?: Queue; // Optional - for variants + AI processing
  BACKUP_QUEUE?: Queue; // Optional - for S3 backup processing
  CUSTOM_DOMAIN_QUEUE?: Queue; // Optional - for custom domain verification
  WEBHOOK_QUEUE?: Queue; // Optional - for webhook delivery processing
  ANALYTICS?: AnalyticsEngineDataset; // Optional - Analytics Engine for metrics
  AI?: Ai; // Optional - Workers AI for image classification
  VECTORIZE?: VectorizeIndex; // Optional - Vector database for semantic search

  // Environment variables
  VERSION?: string;
  ENVIRONMENT?: string;
  DOMAIN?: string;
  CDN_PUBLIC_HOST: string;
  API_HOST: string;
  APP_HOST: string;
  FRONTEND_HOST: string;

  // Authentication Configuration
  // AUTH_MODE: 'none' | 'cloudflare' | 'authjs' (default: 'cloudflare')
  AUTH_MODE?: string;

  // Cloudflare Access (optional - when not set, auth is disabled)
  CF_ACCESS_AUD?: string;
  CF_ACCESS_CERTS_URL?: string;

  // Auth.js Configuration (when AUTH_MODE='authjs')
  // Note: Uses trustHost for auto URL detection, no AUTH_URL needed
  AUTH_SECRET?: string;

  // OAuth Provider Credentials (for Auth.js)
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  MICROSOFT_OAUTH_CLIENT_ID?: string;
  MICROSOFT_OAUTH_CLIENT_SECRET?: string;

  // Custom Domains Configuration
  ENABLE_CUSTOM_DOMAINS?: string; // 'true' or 'false' (default: 'false')
  CUSTOM_DOMAIN_FALLBACK_CNAME?: string; // CNAME target for custom domains
  CLOUDFLARE_ZONE_ID?: string; // Zone ID for custom hostname management

  // Mock auth for local testing (only works when CF_ACCESS_AUD is set)
  MOCK_AUTH_ENABLED?: string;

  // Default user for no-auth mode (defaults to "default-user" if not set)
  DEFAULT_OWNER?: string;

  // Turnstile
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;

  // Security
  API_HASH_SECRET: string;
  UPLOAD_TOKEN_SECRET: string; // Secret for HMAC signing of upload tokens
  BACKUP_ENCRYPTION_KEY?: string; // AES-256 key for encrypting S3 credentials in KV
  ENCRYPTION_ROOT_KEY?: string; // AES-256 key for wrapping TMKs (tenant master keys)

  // Config (optional overrides)
  ALLOWED_VARIANTS?: string; // JSON array
  DEFAULT_VARIANT?: VariantPreset;
  MAX_UPLOAD_BYTES?: string; // Number as string

  // R2/D1/KV/Queue names (for reference)
  R2_BUCKET_NAME?: string;
  D1_DB_NAME?: string;
  KV_CACHE_ID?: string;
  QUEUE_VARIANT_NAME?: string;

  // R2 Custom Domain for image resizing
  // Required for Cloudflare Image Resizing to work with R2
  // Should be a public custom domain pointing to the R2 bucket
  R2_CUSTOM_DOMAIN?: string;

  // AI Classification Configuration
  ENABLE_AI_CLASSIFICATION?: string; // 'true' or 'false' (default: 'false')
  ENABLE_AI_NSFW_DETECTION?: string; // 'true' or 'false' (default: 'false')
  AI_BATCH_SIZE?: string; // Number of images to process per queue batch
  AI_PROCESSING_TIMEOUT_MS?: string; // Timeout for AI processing
  AI_IMAGE_DOWNSCALE_WIDTH?: string; // Width to downscale images to before AI processing
  AI_MIN_CLASSIFICATION_SCORE?: string; // Minimum confidence score for labels (0.0-1.0)
  AI_MAX_LABELS?: string; // Maximum number of labels to store per image

  // Analytics Configuration
  // Cloudflare account ID and API token for querying Analytics Engine
  // Required for batch aggregation of analytics data
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string; // Must have Analytics:Read and Custom Hostnames permissions

  // Analytics feature flags and configuration
  ANALYTICS_REALTIME_ENABLED?: string; // 'true' or 'false' (default: 'true')
  ANALYTICS_BATCH_ENABLED?: string; // 'true' or 'false' (default: 'true')
  ANALYTICS_RETENTION_DAYS?: string; // Number of days to retain analytics data
  SOFT_DELETE_RETENTION_DAYS?: string; // Number of days to retain soft-deleted images
  CLEANUP_CRON?: string; // Cron schedule for cleanup job
  ANALYTICS_AGGREGATION_CRON?: string; // Cron schedule for analytics aggregation
  BACKUP_SYNC_CRON?: string; // Cron schedule for S3 backup sync

  // Audit Log Configuration
  AUDIT_LOG_ENABLED?: string; // 'true' or 'false' (default: 'true')

  // Usage Limits Configuration
  USAGE_LIMITS_ENABLED?: string; // 'true' or 'false' (default: 'false')

  // Stripe Billing Configuration
  STRIPE_ENABLED?: string; // 'true' or 'false' (default: 'false')
  STRIPE_SECRET_KEY?: string; // Stripe secret API key (sk_test_... or sk_live_...)
  STRIPE_PUBLISHABLE_KEY?: string; // Stripe publishable key (pk_test_... or pk_live_...)
  STRIPE_WEBHOOK_SECRET?: string; // Stripe webhook signing secret (whsec_...)
  // GitHub Sponsors Integration
  GITHUB_SPONSORS_CHECK_ENABLED?: string; // 'true' or 'false' (default: 'false')
  GITHUB_SPONSORS_API_URL?: string; // Override sponsors API endpoint
}

// ============================================================================
// Queue Messages
// ============================================================================

export interface VariantQueueMessage {
  image_id: string;
  owner: string;
  album_slug: string;
  filename: string;
  variant: VariantPreset;
}

export interface BackupQueueMessage {
  image_id: string;
  owner: string;
  retry_count?: number;
}

export interface CustomDomainQueueMessage {
  owner: string;
  hostname: string;
  retry_count?: number;
}

export interface WebhookQueueMessage {
  webhook_id: string;
  owner: string; // Required for ownership verification in queue consumer
  event_type: WebhookEvent;
  payload: Record<string, unknown>;
  retry_count?: number;
  triggered_at: string;
}

// ============================================================================
// Webhook Types
// ============================================================================

export type WebhookEvent =
  | 'image.uploaded'
  | 'image.updated'
  | 'image.deleted'
  | 'image.permanently_deleted'
  | 'image.restored'
  | 'album.created'
  | 'album.updated'
  | 'album.deleted';

export interface WebhookResource {
  id: string;
  url: string;
  events: WebhookEvent[];
  description: string | null;
  enabled: boolean;
  failure_count: number;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
  secret?: string; // Only returned on creation
}

export interface WebhookDeliveryResource {
  id: string;
  event_type: string;
  status: number;
  duration_ms: number | null;
  attempt: number;
  delivered_at: string;
}

export interface CreateWebhookRequest {
  url: string;
  events: WebhookEvent[];
  description?: string;
}

export interface UpdateWebhookRequest {
  url?: string;
  events?: WebhookEvent[];
  description?: string | null;
  enabled?: boolean;
}

// ============================================================================
// AI Classification Types
// ============================================================================

export interface RGBColor {
  r: number;
  g: number;
  b: number;
  percentage: number;
}

export interface AIClassificationResult {
  labels: string[];
  labelScores: number[];
  caption: string | null;
  colors: RGBColor[];
  nsfwScore: number | null;
  nsfwFlagged: boolean;
  modelVersion: string;
  processingTimeMs: number;
}

export interface AIAnalysisResource {
  image_id: string;
  labels: string[];
  label_scores: number[];
  caption: string | null;
  colors: RGBColor[];
  nsfw_score: number | null;
  nsfw_flagged: boolean;
  model_version: string;
  processing_time_ms: number;
  created_at: string;
}

export interface HybridSearchResult {
  imageId: string;
  owner: string;
  score: number;
  vectorScore: number;
  ftsScore: number;
}

// ============================================================================
// Audit Log Types
// ============================================================================

/**
 * Metadata stored with audit log entries
 */
export interface AuditLogMetadata {
  fields?: string[]; // Changed fields for updates (e.g., ['description', 'tags'])
  error?: string; // Error message for failed operations
  ip?: string; // Optional IP tracking
  bulkIds?: string[]; // IDs affected by bulk operations
  operation?: string; // Specific operation type (e.g., 'replace_file', 'bulk_delete')
}

/**
 * Audit log entry resource (for API responses)
 */
export interface AuditLogResource {
  id: string;
  created_at: string;
  action: string; // 'create', 'update', 'delete', 'restore'
  resource_type: string; // 'image', 'album', 'tag', etc.
  resource_id: string | null;
  status: string; // 'success', 'failed'
  affected_count: number;
  description: string; // Human-readable description
}

/**
 * Statistics for audit log entries
 */
export interface AuditLogStats {
  total_entries: number;
  additions: number; // count of 'create' actions
  updates: number; // count of 'update' actions
  deletions: number; // count of 'delete' actions
  restores: number; // count of 'restore' actions
  failed_operations: number; // count of 'failed' status
}

export interface AuditLogTimelineEntry {
  date: string; // YYYY-MM-DD
  action: string; // 'create' | 'update' | 'delete' | 'restore'
  count: number;
}

/**
 * Parameters for listing audit logs
 */
export interface ListAuditLogsParams {
  limit?: number;
  cursor?: string;
  action?: string; // Filter by action type
  resource_type?: string; // Filter by resource type
  status?: string; // Filter by status
  date_from?: string; // ISO 8601 date (YYYY-MM-DD)
  date_to?: string; // ISO 8601 date (YYYY-MM-DD)
}

// ============================================================================
// Usage Limits Types
// ============================================================================

/**
 * Result of usage limit check
 */
export interface UsageLimitCheck {
  allowed: boolean; // Whether the operation is allowed
  current: number; // Current image count
  limit: number | null; // Limit for the user's plan (null = unlimited)
  percentage: number; // Usage percentage (0-100+)
  plan: string; // Plan tier name
}

/**
 * Usage limit information (for API responses)
 */
export interface UsageLimitInfo {
  enabled: boolean; // Whether usage limits are enabled
  current: number; // Current image count
  limit: number | null; // Max images allowed (null = unlimited)
  percentage: number; // Usage percentage
  plan: string; // Plan tier
  grace_percentage: number; // Grace buffer percentage
}

// ============================================================================
// Billing & Subscription Types
// ============================================================================

/**
 * Invoice information from Stripe
 */
export interface InvoiceInfo {
  id: string;
  amount_paid: number;
  amount_due: number;
  status: string;
  created: string;
  invoice_pdf: string | null;
  hosted_invoice_url: string | null;
}

/**
 * Payment method information
 */
export interface PaymentMethodInfo {
  type: string;
  last4: string;
  brand: string;
  exp_month?: number;
  exp_year?: number;
}

/**
 * Comprehensive subscription information returned to client
 */
export interface SubscriptionInfo {
  plan_tier: string;
  status: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  billing_cycle: 'monthly' | 'annual' | null;
  price_usd: number;
  invoices: InvoiceInfo[];
  payment_method: PaymentMethodInfo | null;
  is_sponsor?: boolean; // True if user has access via GitHub Sponsors
}

/**
 * Billing plan information for display
 */
export interface BillingPlanInfo {
  tier: string;
  name: string;
  price_monthly_usd: number;
  price_annual_usd: number;
  stripe_price_monthly?: string;
  stripe_price_annual?: string;
  max_images: number;
  features: string[];
  is_current: boolean;
}

/**
 * Stripe checkout session response
 */
export interface CheckoutSessionResponse {
  url: string;
}

/**
 * Stripe portal session response
 */
export interface PortalSessionResponse {
  url: string;
}

/**
 * Request to create checkout session
 */
export interface CreateCheckoutRequest {
  price_id: string;
  plan_tier: 'starter' | 'pro';
  billing_cycle: 'monthly' | 'annual';
}

// ============================================================================
// Encryption API Types
// ============================================================================

/**
 * Encryption status response
 */
export interface EncryptionStatusResponse {
  enabled: boolean;
  tmk_version: number | null;
  encrypted_count: number;
}

/**
 * Enable encryption response
 */
export interface EnableEncryptionResponse {
  enabled: boolean;
  tmk_version: number;
}

/**
 * Rotate encryption key response
 */
export interface RotateKeyResponse {
  tmk_version: number;
  rotated_at: string;
}

/**
 * Key bundle for offline decryption
 */
export interface KeyBundle {
  v: number;
  owner: string;
  kver: number;
  kdf: {
    name: string;
    iterations: number;
    hash: string;
    salt: string;
  };
  alg: string;
  iv: string;
  wrapped_tmk: string;
}

/**
 * Export key bundle request
 */
export interface ExportKeyBundleRequest {
  kver?: number;
  passphrase: string;
}

/**
 * Generate image access token request
 */
export interface GenerateImageTokenRequest {
  variant?: string;
  expires_in?: number;
}

/**
 * Image access token response
 */
export interface ImageAccessTokenResponse {
  token: string;
  url: string;
  expires_at: string;
  variant: string;
}

// ============================================================================
// Utility Types
// ============================================================================

export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] };
