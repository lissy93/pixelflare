/**
 * PixelFlare CDN - Shared TypeScript Types
 *
 * Type definitions used across API and frontend packages.
 */

import type { VariantPreset, AcceptedImageType, ExpirationKey, LicenseKey, VisibilityKey } from '@pixflare/config';

// Re-export config types for convenience
export type { ExpirationKey, LicenseKey, VisibilityKey, VariantPreset, AcceptedImageType };

// ============================================================================
// Database Models (reflecting D1 schema)
// ============================================================================

export interface User {
  owner: string;
  display_name: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface Album {
  owner: string;
  album_slug: string;
  title: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Image {
  id: string;
  owner: string;
  filename: string;
  album_slug: string;
  content_type: string | null;
  size_bytes: number | null;
  width: number | null;
  height: number | null;
  alt: string | null;
  is_private: number; // 0 or 1 (SQLite boolean)
  strip_metadata: number; // 0 or 1
  nsfw: number; // 0 or 1 (SQLite boolean)
  license: string; // License key from config
  visibility: string; // Visibility key from config
  expiration_date: string | null; // ISO timestamp when image expires, null for forever
  uploaded: number; // 0 or 1
  variants_ready: string; // JSON array of variant names
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  last_accessed_at: string | null;
}

export interface ImageTag {
  image_id: string;
  owner: string;
  tag_slug: string;
}

export interface ApiKey {
  key_id: string;
  owner: string;
  key_hash: string;
  scopes: string; // JSON array of scope strings
  created_at: string;
  revoked_at: string | null;
  last_used_at: string | null;
}

export interface ImageAlias {
  alias_owner: string;
  alias_album_slug: string;
  alias_filename: string;
  image_id: string;
  created_at: string;
}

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
  };
  alt: string | null;
  nsfw: boolean;
  license: string;
  visibility: string;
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

export interface ApiKeyResource {
  key_id: string;
  key?: string; // Only present on creation
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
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
  visibility?: string;
  expiration?: string; // Expiration key from config (will be converted to expiration_date)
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
  visibility?: string;
  expiration?: string; // Expiration key from config
  is_private?: boolean;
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
}

// Album update request
export interface UpdateAlbumRequest {
  title?: string;
  description?: string;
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
}

// API key scopes
export type ApiKeyScope = 'read' | 'write' | 'delete';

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
  sort?: 'relevance' | 'recent' | 'bytes';
  dateFrom?: string; // ISO date string (YYYY-MM-DD)
  dateTo?: string;   // ISO date string (YYYY-MM-DD)
}

// ============================================================================
// Cloudflare Access JWT Claims
// ============================================================================

export interface AccessJwtClaims {
  aud: string[];
  email: string;
  sub: string; // User ID
  iss: string;
  iat: number;
  exp: number;
  custom?: {
    username?: string;
    name?: string;
  };
}

// ============================================================================
// Worker Environment Bindings
// ============================================================================

// Import Cloudflare Workers types
import type { R2Bucket, D1Database, KVNamespace, Queue } from '@cloudflare/workers-types';

export interface Env {
  // Bindings
  R2_BUCKET: R2Bucket;
  DB: D1Database;
  KV_CACHE: KVNamespace;
  VARIANT_QUEUE: Queue;

  // Environment variables
  CDN_PUBLIC_HOST: string;
  API_HOST: string;
  APP_HOST: string;

  // Cloudflare Access
  CF_ACCESS_AUD: string;
  CF_ACCESS_CERTS_URL: string;

  // Turnstile
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;

  // Security
  API_HASH_SECRET: string;

  // Config (optional overrides)
  ALLOWED_VARIANTS?: string; // JSON array
  DEFAULT_VARIANT?: VariantPreset;
  MAX_UPLOAD_BYTES?: string; // Number as string

  // R2/D1/KV/Queue names (for reference)
  R2_BUCKET_NAME?: string;
  D1_DB_NAME?: string;
  KV_CACHE_ID?: string;
  QUEUE_VARIANT_NAME?: string;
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

// ============================================================================
// Utility Types
// ============================================================================

export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] };
