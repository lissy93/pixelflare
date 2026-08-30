import type {
  R2Bucket,
  D1Database,
  KVNamespace,
  Queue,
  Ai,
  VectorizeIndex,
  WorkerVersionMetadata,
} from '@cloudflare/workers-types';
import type { VariantPreset } from '@pixflare/config';

export interface AnalyticsEngineDataset {
  writeDataPoint(data: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void;
}

export interface Env {
  R2_BUCKET: R2Bucket;
  DB: D1Database;
  KV_CACHE: KVNamespace;
  VARIANT_QUEUE?: Queue;
  BACKUP_QUEUE?: Queue;
  CUSTOM_DOMAIN_QUEUE?: Queue;
  WEBHOOK_QUEUE?: Queue;
  ANALYTICS?: AnalyticsEngineDataset;
  AI?: Ai;
  VECTORIZE?: VectorizeIndex;
  CF_VERSION_METADATA?: WorkerVersionMetadata;

  // Build metadata, injected at deploy time by scripts/tasks/09-deploy-workers.sh
  VERSION?: string;
  GIT_COMMIT?: string;
  BUNDLE_SHA256?: string;
  ENVIRONMENT?: string;
  DOMAIN?: string;
  CDN_PUBLIC_HOST: string;
  API_HOST: string;
  APP_HOST: string;
  FRONTEND_HOST: string;

  AUTH_MODE?: string;
  CF_ACCESS_AUD?: string;
  CF_ACCESS_CERTS_URL?: string;
  AUTH_SECRET?: string;
  GITHUB_OAUTH_CLIENT_ID?: string;
  GITHUB_OAUTH_CLIENT_SECRET?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
  MICROSOFT_OAUTH_CLIENT_ID?: string;
  MICROSOFT_OAUTH_CLIENT_SECRET?: string;

  ENABLE_CUSTOM_DOMAINS?: string;
  CUSTOM_DOMAIN_FALLBACK_CNAME?: string;
  CLOUDFLARE_ZONE_ID?: string;

  MOCK_AUTH_ENABLED?: string;
  DEFAULT_OWNER?: string;

  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;

  API_HASH_SECRET: string;
  UPLOAD_TOKEN_SECRET: string;
  BACKUP_ENCRYPTION_KEY?: string;
  ENCRYPTION_ROOT_KEY?: string;

  ALLOWED_VARIANTS?: string;
  DEFAULT_VARIANT?: VariantPreset;
  MAX_UPLOAD_BYTES?: string;

  R2_BUCKET_NAME?: string;
  D1_DB_NAME?: string;
  KV_CACHE_ID?: string;
  QUEUE_VARIANT_NAME?: string;

  R2_CUSTOM_DOMAIN?: string;

  ENABLE_AI_CLASSIFICATION?: string;
  ENABLE_AI_NSFW_DETECTION?: string;
  AI_BATCH_SIZE?: string;
  AI_PROCESSING_TIMEOUT_MS?: string;
  AI_IMAGE_DOWNSCALE_WIDTH?: string;
  AI_MIN_CLASSIFICATION_SCORE?: string;
  AI_MAX_LABELS?: string;

  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;

  ANALYTICS_REALTIME_ENABLED?: string;
  ANALYTICS_BATCH_ENABLED?: string;
  ANALYTICS_RETENTION_DAYS?: string;
  SOFT_DELETE_RETENTION_DAYS?: string;
  CLEANUP_CRON?: string;
  ANALYTICS_AGGREGATION_CRON?: string;
  BACKUP_SYNC_CRON?: string;

  AUDIT_LOG_ENABLED?: string;
  USAGE_LIMITS_ENABLED?: string;

  STRIPE_ENABLED?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_PUBLISHABLE_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  GITHUB_SPONSORS_CHECK_ENABLED?: string;
  GITHUB_SPONSORS_API_URL?: string;
}
