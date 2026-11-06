import type { ExpirationKey, VariantPreset } from '@pixflare/config';
import type { ApiKeyScope } from './auth';

export interface PaginatedResponse<T> {
  data: T[];
  next_cursor: string | null;
}

export interface CreateImageRequest {
  filename: string;
  album?: string;
  tags?: string[];
  strip_metadata?: boolean;
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: ExpirationKey;
  encrypt?: boolean;
  embed_license?: boolean;
  turnstile_token?: string;
  width?: number;
  height?: number;
  size_bytes?: number;
  content_type?: string;
}

export interface UpdateImageRequest {
  filename?: string;
  album?: string;
  tags?: string[];
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: ExpirationKey;
  is_private?: boolean;
  embed_license?: boolean;
}

export interface ReplaceImageRequest {
  content_type?: string;
  size_bytes?: number;
  width?: number;
  height?: number;
  tags?: string[];
  alt?: string;
  nsfw?: boolean;
  license?: string;
  visibility?: 'public' | 'private' | 'unlisted';
  expiration?: ExpirationKey;
}

export interface GenerateVariantsRequest {
  variants: VariantPreset[];
}

export interface CreateAlbumRequest {
  album: string;
  title: string;
  description?: string;
  permission?: 'public' | 'private';
}

export interface UpdateAlbumRequest {
  title?: string;
  description?: string;
  permission?: 'public' | 'private';
  color?: string | null;
  is_favourited?: boolean;
}

export interface CreateTagRequest {
  tag: string;
  description?: string;
  color?: string;
}

export interface UpdateTagRequest {
  description?: string;
  color?: string;
}

export interface CreateApiKeyRequest {
  scopes: ApiKeyScope[];
  name?: string;
  expires_in_days?: number;
  allowed_ips?: string[];
}

export interface UpdateProfileRequest {
  name?: string | null;
  profile_picture?: string | null;
  bio?: string | null;
  website?: string | null;
  github?: string | null;
  profile_visibility?: 'public' | 'private' | null;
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

export interface ListImagesParams {
  limit?: number;
  cursor?: string;
  album?: string;
  tag?: string | string[];
  include_deleted?: boolean;
  is_favourited?: boolean;
  search?: string;
  sort?: 'relevance' | 'recent' | 'bytes' | 'requests';
  offset?: number;
  dateFrom?: string;
  dateTo?: string;
  include_metadata?: boolean;
}

export interface HealthResponse {
  status: 'ok' | 'error';
  time: string;
  owner_scope_valid?: boolean;
}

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
    commit: string;
    bundle_sha256: string;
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

export interface DeploymentInfo {
  id: string;
  tag: string;
  timestamp: string;
}

export interface DetailedStatusResponse extends StatusResponse {
  deployment: DeploymentInfo;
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
