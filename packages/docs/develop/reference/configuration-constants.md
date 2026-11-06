---
title: Configuration Constants
description: Application configuration constants and defaults
priority: 30
---

# Configuration Constants

Centralized configuration constants from the [`@pixflare/config`](https://github.com/Lissy93/pixelflare/tree/main/packages/config) package.

:::info Constants Overview
**283 constants** across **29 categories**
:::

:::tip Auto-generated
Generated from [`config/src/`](https://github.com/Lissy93/pixelflare/tree/main/packages/config/src). Run `pnpm docs:gen` to update.
:::

## About

**Source:** [`config/src/about.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/about.ts)

### `SITE`

```typescript
{
  title: 'Pixelflare',
  icon: '/favicon.png',
  description:
    'Welcome to Pixelflare. The edge...
```

### `REPO`

```typescript
{
  host: 'https://github.com',
  user: 'lissy93',
  name: 'pixelflare',
}
```

### `LINKS`

```typescript
{
  homepage: 'https://pixelflare.cc',
  web_ui: '',
  docs: 'https://pixelflare.cc/docs',
  api_spe...
```

### `LEGAL`

```typescript
{
  license: `${REPO.host}/${REPO.user}/${REPO.name}/blob/main/LICENSE`,
  security: '/security.txt'...
```

### `AUTHOR`

```typescript
{
  name: 'Alicia Sykes',
  github: 'https://github.com/lissy93',
  sponsor: 'https://github.com/spo...
```

### `LICENSE`

```typescript
{
  name: 'MIT',
  url: LEGAL.license,
  author: AUTHOR.name,
  authorUrl: AUTHOR.website,
  date: n...
```

### `SUPPORT`

```typescript
{
  email: 'support@as93.net',
}
```

### `PROFILE`

```typescript
{
  name: AUTHOR.name,
  username: '@Lissy93',
  avatar: `${AUTHOR.github}.png`,
  bio: 'I build and...
```

### `OTHER_APPS`

```typescript
{
  url: 'https://lissy93.github.io',
}
```

### `GITHUB_ISSUES`

```typescript
{
  url: `${REPO.host}/${REPO.user}/${REPO.name}/issues/new/choose`,
}
```

---

## Ai Classification

**Source:** [`config/src/ai-classification.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/ai-classification.ts)

### `AI_MODELS`

```typescript
{
 *   CLASSIFIER: '@cf/microsoft/resnet-50',  // Change this
 *   CAPTIONER: '@cf/llava-hf/llava-1....
```

### `AI_MODELS`

```typescript
{
  /** Image classification model - ResNet-50 */
  // Other options: @cf/facebook/detr-resnet-50, @...
```

### `AI_SUPPORTED_FORMATS`

```typescript
['image/jpeg', 'image/png', 'image/avif'] as const;
```

### `AI_PROCESSING`

```typescript
{
  /** Downscale images to this width before AI processing (cost optimization) */
  DOWNSCALE_WIDTH...
```

### `AI_SEARCH`

```typescript
{
  /** Weight for vector similarity in hybrid search (0.0-1.0) */
  VECTOR_WEIGHT: 0.6,
  /** Weigh...
```

### `AI_COLORS`

```typescript
{
  /** Maximum number of dominant colors to extract */
  MAX_COLORS: 5,
  /** Minimum percentage of...
```

### `AI_ERROR_MESSAGES`

```typescript
{
  VECTORIZE_LOCAL_DEV: 'run remotely',
  AI_BINDING_MISSING: 'AI binding not available',
  WORKERS...
```

### `AI_FEATURES`

```typescript
{
  /** Enable AI classification (labels + captions) */
  CLASSIFICATION: true,
  /** Enable NSFW de...
```

---

## Analytics

**Source:** [`config/src/analytics.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/analytics.ts)

### `ANALYTICS_MAX_DAYS`

```typescript
90;
```

### `ANALYTICS_DEFAULT_DAYS`

```typescript
30;
```

### `ANALYTICS_REALTIME_ENABLED_DEFAULT`

```typescript
true;
```

### `ANALYTICS_BATCH_ENABLED_DEFAULT`

```typescript
true;
```

### `ANALYTICS_AGGREGATION_CRON_DEFAULT`

```typescript
'0 2 * * *';
```

### `ANALYTICS_AGGREGATION_DAYS_DEFAULT`

```typescript
1;
```

### `ANALYTICS_DATASET_DEFAULT`

```typescript
'pixflare_cdn_metrics';
```

### `ANALYTICS_DATASET`

```typescript
ANALYTICS_DATASET_DEFAULT;
```

### `ANALYTICS_RETENTION_DAYS_DEFAULT`

```typescript
90;
```

### `ANALYTICS_UNKNOWN_COUNTRY`

```typescript
'XX';
```

### `ANALYTICS_REFERRER_MAX_LENGTH`

```typescript
2048;
```

### `ANALYTICS_TRACK_DIRECT_REFERRER`

```typescript
true;
```

### `ANALYTICS_DEFAULT_REFERRER_LIMIT`

```typescript
20;
```

---

## Api

**Source:** [`config/src/api.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/api.ts)

### `RATE_LIMITS`

```typescript
{
  /**
   * Base limits per minute for different request types
   * These are multiplied by plan an...
```

### `RATE_LIMIT_UPLOAD_BURST`

```typescript
RATE_LIMITS.uploads.burst;
```

### `RATE_LIMIT_UPLOAD_WINDOW_MS`

```typescript
RATE_LIMITS.uploads.window;
```

### `RATE_LIMIT_UPLOAD_DAILY`

```typescript
RATE_LIMITS.uploads.daily;
```

### `RATE_LIMIT_CDN_VARIANT_MISS`

```typescript
RATE_LIMITS.cdn.variantMiss;
```

### `RATE_LIMIT_PUBLIC_ENDPOINT`

```typescript
RATE_LIMITS.publicEndpoint.limit;
```

### `RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS`

```typescript
RATE_LIMITS.publicEndpoint.window;
```

### `RATE_LIMIT_MIN_TTL_SECONDS`

```typescript
RATE_LIMITS.cache.minBucketTtl;
```

### `RATE_LIMIT_MULTIPLIER_FREE`

```typescript
RATE_LIMITS.planMultipliers.free;
```

### `RATE_LIMIT_MULTIPLIER_STARTER`

```typescript
RATE_LIMITS.planMultipliers.starter;
```

### `RATE_LIMIT_MULTIPLIER_PRO`

```typescript
RATE_LIMITS.planMultipliers.pro;
```

### `RATE_LIMIT_PLAN_CACHE_TTL_SECONDS`

```typescript
RATE_LIMITS.cache.planTierTtl;
```

### `RATE_LIMIT_WINDOW_MS`

```typescript
RATE_LIMITS.cdn.window;
```

### `RATE_LIMIT_CDN_MAX`

```typescript
RATE_LIMITS.cdn.variantMiss;
```

### `CUSTOM_TRANSFORM_RATE_LIMIT`

```typescript
RATE_LIMITS.customTransform.limit;
```

### `CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS`

```typescript
RATE_LIMITS.customTransform.window;
```

### `MAX_CUSTOM_VARIANTS_PER_IMAGE`

```typescript
RATE_LIMITS.customTransform.maxVariantsPerImage;
```

### `API_KEY_PREFIX`

```typescript
'pxf_';
```

### `API_KEY_LENGTH`

```typescript
32;
```

### `MAX_API_KEY_EXPIRATION_DAYS`

```typescript
365;
```

### `MAX_API_KEY_NAME_LENGTH`

```typescript
100;
```

### `DEFAULT_RANDOM_ID_LENGTH`

```typescript
16;
```

### `MS_PER_SECOND`

```typescript
1000;
```

### `MS_PER_MINUTE`

```typescript
60 * MS_PER_SECOND;
```

### `MS_PER_HOUR`

```typescript
60 * MS_PER_MINUTE;
```

### `MS_PER_DAY`

```typescript
24 * MS_PER_HOUR;
```

### `AUTO_COMPLETE_LOCK_TTL_SEC`

```typescript
120;
```

### `AUTO_COMPLETE_RETRY_DELAY_MS`

```typescript
250;
```

### `METADATA_REFRESH_RETRY_COUNT`

```typescript
3;
```

### `METADATA_REFRESH_RETRY_DELAY_MS`

```typescript
50;
```

### `LAST_ACCESSED_THROTTLE_TTL_SEC`

```typescript
3600;
```

### `LOG_REQUEST_ID_LENGTH`

```typescript
8;
```

### `SLOW_REQUEST_THRESHOLD_MS`

```typescript
1500;
```

---

## Audit

**Source:** [`config/src/audit.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/audit.ts)

### `AUDIT_LOG`

```typescript
{
  /**
   * Whether audit logging is enabled by default
   * Can be overridden by AUDIT_LOG_ENABLED...
```

---

## Auth

**Source:** [`config/src/auth.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/auth.ts)

### `DEFAULT_NO_AUTH_OWNER`

```typescript
'admin';
```

### `MAX_OWNER_USERNAME_LENGTH`

```typescript
24;
```

### `OWNER_USERNAME_HASH_LENGTH`

```typescript
8;
```

### `OWNER_USERNAME_PREFIX_LENGTH`

```typescript
16;
```

---

## Billing

**Source:** [`config/src/billing.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/billing.ts)

### `BILLING`

```typescript
{
  // Stripe product/price IDs
  STRIPE: {
    // Pinned Stripe API version, bump alongside the str...
```

---

## Cleanup

**Source:** [`config/src/cleanup.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/cleanup.ts)

### `ORPHANED_UPLOAD_RETENTION_HOURS`

```typescript
24;
```

---

## Custom Domains

**Source:** [`config/src/custom-domains.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-domains.ts)

### `SUBDOMAIN_REGEX`

```typescript
/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
```

### `MAX_HOSTNAME_LENGTH`

```typescript
253;
```

### `MIN_HOSTNAME_LENGTH`

```typescript
3;
```

### `MAX_LABEL_LENGTH`

```typescript
63;
```

### `VERIFICATION_POLL_INTERVAL_MS`

```typescript
30_000;
```

### `VERIFICATION_MAX_RETRIES`

```typescript
40;
```

### `VERIFICATION_TIMEOUT_MS`

```typescript
1_200_000;
```

### `HOSTNAME_CACHE_TTL_SECONDS`

```typescript
3600;
```

### `HOSTNAME_CACHE_KEY_PREFIX`

```typescript
'custom_domain:';
```

### `MAX_CUSTOM_DOMAINS`

```typescript
99;
```

### `DEFAULT_SSL_MODE`

```typescript
'flexible' as const;
```

### `VERIFICATION_METHODS`

```typescript
['txt', 'http'] as const;
```

### `FORBIDDEN_SUBDOMAINS`

```typescript
[
  'www',
  'mail',
  'smtp',
  'pop',
  'pop3',
  'imap',
  'ftp',
  'localhost',
  'admin',
  'ro...
```

### `ERROR_MESSAGES`

```typescript
{
  INVALID_FORMAT: 'Hostname must be a valid subdomain (e.g., cdn.example.com)',
  APEX_NOT_SUPPORT...
```

---

## Custom Transform Fields

**Source:** [`config/src/custom-transform-fields.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-fields.ts)

### `CUSTOM_TRANSFORM_FIELDS`

```typescript
[
  {
    key: 'w',
    label: 'Width (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1...
```

---

## Custom Transform Params

**Source:** [`config/src/custom-transform-params.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts)

### `MAX_DIMENSION`

```typescript
4096;
```

### `MIN_DIMENSION`

```typescript
1;
```

### `COLOR_FACTOR_MIN`

```typescript
0.5;
```

### `COLOR_FACTOR_MAX`

```typescript
2.0;
```

### `SATURATION_MIN`

```typescript
0;
```

### `SATURATION_MAX`

```typescript
2.0;
```

### `CUSTOM_PARAM_KEYS`

```typescript
[
  'w',
  'h',
  'fit',
  'q',
  'f',
  'g',
  'trim',
  'blur',
  'sharpen',
  'br',
  'co',
  'sa...
```

---

## Deletion

**Source:** [`config/src/deletion.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/deletion.ts)

### `DELETION_RETENTION_DAYS`

```typescript
30;
```

### `DELETION_CLEANUP_INTERVAL_HOURS`

```typescript
24;
```

---

## Encryption

**Source:** [`config/src/encryption.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/encryption.ts)

### `ENCRYPTION_ALGORITHM`

```typescript
'AES-GCM' as const;
```

### `KEY_LENGTH_BYTES`

```typescript
32;
```

### `IV_LENGTH_BYTES`

```typescript
12;
```

### `TAG_LENGTH_BYTES`

```typescript
16;
```

### `TMK_KV_PREFIX`

```typescript
'tmk' as const;
```

### `DEFAULT_TMK_VERSION`

```typescript
1;
```

### `MAX_TMK_VERSION`

```typescript
1000;
```

### `TMK_KV_EXPIRATION_SECONDS`

```typescript
undefined;
```

### `DEFAULT_ACCESS_TOKEN_EXPIRY_SECONDS`

```typescript
3600;
```

### `MIN_ACCESS_TOKEN_EXPIRY_SECONDS`

```typescript
300;
```

### `MAX_ACCESS_TOKEN_EXPIRY_SECONDS`

```typescript
7 * 24 * 3600;
```

### `ACCESS_TOKEN_ALGORITHM`

```typescript
'HMAC' as const;
```

### `ACCESS_TOKEN_SEPARATOR`

```typescript
'|' as const;
```

### `BUNDLE_KDF`

```typescript
'PBKDF2' as const;
```

### `BUNDLE_KDF_ITERATIONS`

```typescript
100000;
```

### `BUNDLE_KDF_HASH`

```typescript
'SHA-256' as const;
```

### `BUNDLE_SALT_LENGTH_BYTES`

```typescript
16;
```

### `ENCRYPTION_METADATA_VERSION`

```typescript
1;
```

### `MAX_TMK_ROTATIONS_PER_HOUR`

```typescript
5;
```

### `MAX_BUNDLE_EXPORTS_PER_HOUR`

```typescript
10;
```

### `MAX_TOKEN_GENERATIONS_PER_IMAGE_PER_MINUTE`

```typescript
20;
```

### `CRYPTO_EVENT_TYPES`

```typescript
{
  TMK_CREATE: 'tmk_create',
  TMK_ROTATE: 'tmk_rotate',
  IMG_ENCRYPT: 'img_encrypt',
  BUNDLE_EXP...
```

---

## Headers

**Source:** [`config/src/headers.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/headers.ts)

### `CACHE_CONTROL_IMMUTABLE`

```typescript
'public, max-age=31536000, immutable';
```

### `CACHE_CONTROL_PRIVATE`

```typescript
'private, no-cache, must-revalidate';
```

### `CACHE_CONTROL_VARIANT_PENDING`

```typescript
'public, max-age=3600';
```

### `CACHE_CONTROL_NO_STORE`

```typescript
'no-store, no-cache, must-revalidate, proxy-revalidate';
```

### `CACHE_CONTROL_NOT_FOUND`

```typescript
'public, max-age=300';
```

### `CORS_ALLOW_ALL_ORIGINS`

```typescript
'*';
```

### `CORS_CDN_METHODS`

```typescript
'GET, HEAD, OPTIONS';
```

### `CORS_API_METHODS`

```typescript
'GET, POST, PUT, PATCH, DELETE, OPTIONS';
```

### `CORS_ALLOWED_HEADERS`

```typescript
'Content-Type, Authorization';
```

### `CORS_MAX_AGE`

```typescript
'86400';
```

### `X_CONTENT_TYPE_OPTIONS`

```typescript
'nosniff';
```

### `X_FRAME_OPTIONS_DENY`

```typescript
'DENY';
```

### `X_FRAME_OPTIONS_SAMEORIGIN`

```typescript
'SAMEORIGIN';
```

### `REFERRER_POLICY`

```typescript
'strict-origin-when-cross-origin';
```

### `PERMISSIONS_POLICY`

```typescript
'geolocation=(), microphone=(), camera=()';
```

### `STRICT_TRANSPORT_SECURITY`

```typescript
'max-age=31536000
```

### `CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN`

```typescript
'cross-origin';
```

### `CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN`

```typescript
'same-origin';
```

### `CROSS_ORIGIN_EMBEDDER_POLICY`

```typescript
'require-corp';
```

### `CROSS_ORIGIN_OPENER_POLICY`

```typescript
'same-origin';
```

### `CSP_API`

```typescript
"default-src 'none'
```

### `CSP_CDN`

```typescript
"default-src 'none'
```

### `CSP_API_DOCS`

```typescript
"default-src 'self'
```

### `CSP_AUTHJS`

```typescript
"default-src 'self'
```

### `CONTENT_DISPOSITION_INLINE`

```typescript
'inline';
```

### `CONTENT_DISPOSITION_ATTACHMENT`

```typescript
'attachment';
```

### `X_REQUEST_ID`

```typescript
'X-Request-ID';
```

### `X_MOCK_AUTH`

```typescript
'X-Mock-Auth';
```

### `X_VARIANT_STATUS`

```typescript
'X-Variant-Status';
```

### `X_IMAGE_ID`

```typescript
'X-Image-ID';
```

### `PRAGMA_NO_CACHE`

```typescript
'no-cache';
```

### `EXPIRES_IMMEDIATE`

```typescript
'0';
```

### `SECURITY_HEADERS_API`

```typescript
{
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'X-Frame-Options': X_FRAME_OPTIONS_DENY,
  '...
```

### `SECURITY_HEADERS_CDN`

```typescript
{
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'Referrer-Policy': REFERRER_POLICY,
  'Permi...
```

### `SECURITY_HEADERS`

```typescript
SECURITY_HEADERS_API;
```

### `CORS_HEADERS_CDN`

```typescript
{
  'Access-Control-Allow-Origin': CORS_ALLOW_ALL_ORIGINS,
  'Access-Control-Allow-Methods': CORS_CD...
```

### `CORS_HEADERS_API_PREFLIGHT`

```typescript
{
  'Access-Control-Allow-Methods': CORS_API_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED...
```

### `NO_CACHE_HEADERS`

```typescript
{
  'Cache-Control': CACHE_CONTROL_NO_STORE,
  Pragma: PRAGMA_NO_CACHE,
  Expires: EXPIRES_IMMEDIATE...
```

### `CLIENT_HINT_HEADERS`

```typescript
{
  'Accept-CH': 'Sec-CH-DPR, Sec-CH-Viewport-Width, Sec-CH-Width',
  'Critical-CH': 'Sec-CH-DPR',
 ...
```

### `HSTS_HEADER`

```typescript
STRICT_TRANSPORT_SECURITY;
```

---

## Image Formats

**Source:** [`config/src/image-formats.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-formats.ts)

### `VALID_IMAGE_FORMATS`

```typescript
['webp', 'avif', 'png', 'jpg', 'jpeg'] as const;
```

### `CONVERTIBLE_IMAGE_FORMATS`

```typescript
['webp', 'avif', 'jpg', 'jpeg'] as const;
```

### `AVIF_SIZE_LIMITS`

```typescript
{
  /** Hard limit when format=avif is explicitly requested */
  EXPLICIT_REQUEST_MAX: 1600,
  /** S...
```

### `IMAGE_FORMAT_MIME_TYPES`

```typescript
{
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'imag...
```

---

## Image Transforms

**Source:** [`config/src/image-transforms.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-transforms.ts)

### `IMAGE_FIT_MODES`

```typescript
['scale-down', 'contain', 'cover', 'crop', 'pad', 'squeeze'] as const;
```

### `DEFAULT_FIT_MODE`

```typescript
'scale-down';
```

### `IMAGE_FORMATS`

```typescript
[
  'avif',
  'webp',
  'jpeg',
  'baseline-jpeg',
  'png',
  'png-force',
  'svg',
  'json',
] as c...
```

### `DEFAULT_IMAGE_FORMAT`

```typescript
undefined;
```

### `IMAGE_GRAVITY_PRESETS`

```typescript
['auto', 'face', 'left', 'right', 'top', 'bottom', 'center'] as const;
```

### `DEFAULT_GRAVITY`

```typescript
'auto';
```

### `IMAGE_QUALITY_PRESETS`

```typescript
{
  /** Maximum quality, larger file size */
  max: 100,
  /** High quality for hero images */
  hig...
```

### `IMAGE_QUALITY_MIN`

```typescript
1;
```

### `IMAGE_QUALITY_MAX`

```typescript
100;
```

### `DEFAULT_IMAGE_QUALITY`

```typescript
IMAGE_QUALITY_PRESETS.default;
```

### `IMAGE_METADATA_OPTIONS`

```typescript
['none', 'copyright', 'keep'] as const;
```

### `DEFAULT_METADATA_OPTION`

```typescript
'none';
```

### `IMAGE_ROTATION_ANGLES`

```typescript
[0, 90, 180, 270] as const;
```

### `IMAGE_FLIP_OPTIONS`

```typescript
['h', 'v', 'hv'] as const;
```

### `BLUR_MIN`

```typescript
1;
```

### `BLUR_MAX`

```typescript
250;
```

### `SHARPEN_MIN`

```typescript
0;
```

### `SHARPEN_MAX`

```typescript
10;
```

### `COLOR_FACTOR_DEFAULT`

```typescript
1.0;
```

### `IMAGE_SIZE_LIMITS`

```typescript
{
  /** Minimum width/height in pixels */
  minDimension: 1,
  /** Maximum width in pixels */
  maxW...
```

### `DEFAULT_DPR`

```typescript
1;
```

### `DEFAULT_TRANSFORM_OPTIONS`

```typescript
{
  fit: DEFAULT_FIT_MODE,
  format: DEFAULT_IMAGE_FORMAT,
  quality: DEFAULT_IMAGE_QUALITY,
  metad...
```

---

## Image Variants

**Source:** [`config/src/image-variants.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-variants.ts)

### `VARIANT_PRESETS`

```typescript
[
  'original',
  'w128',
  'w256',
  'w512',
  'w1024',
  'w1536',
  'w2048',
  'thumb',
  'og-imag...
```

### `DEFAULT_VARIANT`

```typescript
'original';
```

### `VARIANT_CONFIG`

```typescript
{
  original: {
    description: 'Original image (no transformation)',
    label: 'Original - Full r...
```

---

## Licenses

**Source:** [`config/src/licenses.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/licenses.ts)

### `LICENSES`

```typescript
[
  {
    key: 'none',
    name: 'None',
    description: 'No license specified
```

---

## Logging

**Source:** [`config/src/logging.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/logging.ts)

### `VERY_SLOW_REQUEST_THRESHOLD_MS`

```typescript
5000;
```

### `LOG_SAMPLING_RATES`

```typescript
{
  development: 1.0, // 100% - log everything in dev
  production: 0.1, // 10% - sample 10% of requ...
```

### `LOG_RETENTION_DAYS`

```typescript
{
  cloudflare_dashboard: 30, // Cloudflare Workers Logs retention
  r2_archive: 365, // Long-term s...
```

### `LOGPUSH_CONFIG`

```typescript
{
  // R2 bucket path structure for logs
  pathPrefix: 'logs/workers',
  pathDateFormat: 'YYYY/MM/DD...
```

### `STRUCTURED_LOG_FIELDS`

```typescript
[
  'timestamp',
  'level',
  'message',
  'requestId',
  'userId',
  'path',
  'method',
  'statusC...
```

### `SENSITIVE_LOG_FIELDS`

```typescript
[
  'password',
  'token',
  'secret',
  'apiKey',
  'privateKey',
  'authorization',
  'cookie',
  ...
```

---

## Mcp

**Source:** [`config/src/mcp.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/mcp.ts)

### `MCP_PATH`

```typescript
'/mcp';
```

### `MCP_SERVER_NAME`

```typescript
'pixelflare';
```

### `MCP_SERVER_INFO`

```typescript
{
  title: SITE.title,
  description: 'Upload, organise and embed your Pixelflare images',
  website...
```

### `MCP_MAX_BODY_BYTES`

```typescript
64 * 1024;
```

### `MCP_INSTRUCTIONS`

```typescript
[
  "Manage the user's Pixelflare image library: images, albums and tags.",
  'To upload, call creat...
```

---

## Mime Types

**Source:** [`config/src/mime-types.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/mime-types.ts)

### `MIME_IMAGE_JPEG`

```typescript
'image/jpeg';
```

### `MIME_IMAGE_PNG`

```typescript
'image/png';
```

### `MIME_IMAGE_WEBP`

```typescript
'image/webp';
```

### `MIME_IMAGE_AVIF`

```typescript
'image/avif';
```

### `MIME_IMAGE_GIF`

```typescript
'image/gif';
```

### `MIME_IMAGE_SVG`

```typescript
'image/svg+xml';
```

### `MIME_IMAGE_HEIC`

```typescript
'image/heic';
```

### `MIME_IMAGE_HEIF`

```typescript
'image/heif';
```

### `MIME_APPLICATION_JSON`

```typescript
'application/json';
```

### `MIME_APPLICATION_OCTET_STREAM`

```typescript
'application/octet-stream';
```

### `MIME_MULTIPART_FORM_DATA`

```typescript
'multipart/form-data';
```

### `MIME_APPLICATION_FORM_URLENCODED`

```typescript
'application/x-www-form-urlencoded';
```

### `DEFAULT_IMAGE_MIME_TYPE`

```typescript
MIME_IMAGE_JPEG;
```

### `DEFAULT_MIME_TYPE`

```typescript
MIME_APPLICATION_OCTET_STREAM;
```

---

## Pagination

**Source:** [`config/src/pagination.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/pagination.ts)

### `PAGINATION_OPTIONS`

```typescript
[5, 10, 25, 50, 100] as const;
```

### `PAGINATION`

```typescript
{
  DEFAULT_LIMIT: 10, // Default page size
  MAX_LIMIT: 200, // Maximum page size allowed
  MIN_LIM...
```

### `DB_QUERY_BATCH_SIZE`

```typescript
90;
```

### `MAX_BATCH_IDS`

```typescript
50;
```

---

## Scheduled

**Source:** [`config/src/scheduled.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/scheduled.ts)

### `CLEANUP_CRON_DEFAULT`

```typescript
'0 1 * * *';
```

### `ANALYTICS_CRON_DEFAULT`

```typescript
'0 2 * * *';
```

### `BACKUP_SYNC_CRON_DEFAULT`

```typescript
'0 3 * * *';
```

### `CLEANUP_ENABLED_DEFAULT`

```typescript
true;
```

### `ANALYTICS_AGGREGATION_ENABLED_DEFAULT`

```typescript
true;
```

### `BACKUP_SYNC_ENABLED_DEFAULT`

```typescript
true;
```

### `SOFT_DELETE_RETENTION_DAYS_DEFAULT`

```typescript
30;
```

### `SOFT_DELETE_RETENTION_MS_DEFAULT`

```typescript
SOFT_DELETE_RETENTION_DAYS_DEFAULT * 24 * 60 * 60 * 1000;
```

---

## Security

**Source:** [`config/src/security.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/security.ts)

### `PATH_TRAVERSAL_PATTERN`

```typescript
/\.\.|\/\.\.|\.\/|\\|%2e%2e|%252e%252e|%2f|%5c/gi;
```

### `MAX_PATH_DEPTH`

```typescript
5;
```

### `BLOCKED_FILENAME_PATTERNS`

```typescript
[
  /^\./, // Hidden files
  /\.(exe|bat|cmd|sh|ps1|scr|com|pif)$/i, // Executable files
  /\.\./g, ...
```

### `CONTENT_TYPE_DETECTION_SAMPLE_SIZE`

```typescript
100;
```

### `MAX_IMAGE_DIMENSION`

```typescript
50000;
```

### `MIN_IMAGE_DIMENSION`

```typescript
1;
```

### `IMAGE_MAGIC_BYTES`

```typescript
{
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/gif': [0x47,...
```

---

## Status Checks

**Source:** [`config/src/status-checks.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/status-checks.ts)

### `DEPENDENCY_SERVICES`

```typescript
[
  {
    key: 'database',
    label: 'Database (D1)',
    icon: 'Database',
    core: true,
    des...
```

### `QUEUE_BINDINGS`

```typescript
[
  { key: 'VARIANT_QUEUE', label: 'Variant Queue' },
  { key: 'BACKUP_QUEUE', label: 'Backup Queue'...
```

---

## Storage

**Source:** [`config/src/storage.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/storage.ts)

### `PRESIGNED_URL_EXPIRATION_SECONDS`

```typescript
3600;
```

---

## Ui

**Source:** [`config/src/ui.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/ui.ts)

### `UI_NAVIGATION_DELAY_MS`

```typescript
50;
```

### `MAX_RECENT_SEARCHES`

```typescript
10;
```

### `MAX_ITEMS_IN_MEMORY`

```typescript
500;
```

### `SEARCH_DEFAULT_LIMIT`

```typescript
100;
```

### `MAX_SAVED_VARIANTS`

```typescript
20;
```

### `MAX_VARIANT_NAME_LENGTH`

```typescript
50;
```

---

## Upload Constraints

**Source:** [`config/src/upload-constraints.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/upload-constraints.ts)

### `EXPIRATION_OPTIONS`

```typescript
[
  { key: 'forever', name: 'Forever', description: 'Never expires', duration: null },
  { key: '1ho...
```

### `DEFAULT_LICENSE`

```typescript
'none';
```

### `DEFAULT_VISIBILITY`

```typescript
'unlisted';
```

### `LOCKED_VISIBILITY`

```typescript
'public';
```

### `NSFW_ALLOWED`

```typescript
false;
```

### `DEFAULT_NSFW`

```typescript
false;
```

### `MAX_FILE_SIZE`

```typescript
100 * 1024 * 1024;
```

### `MAX_FILENAME_LEN`

```typescript
128;
```

### `MAX_TAGS_PER_IMAGE`

```typescript
20;
```

### `MAX_TAG_LENGTH`

```typescript
50;
```

### `MAX_ALBUM_SLUG_LENGTH`

```typescript
50;
```

### `MAX_ALBUM_TITLE_LENGTH`

```typescript
100;
```

### `MAX_ALBUM_DESCRIPTION_LENGTH`

```typescript
500;
```

### `MAX_ALT_TEXT_LENGTH`

```typescript
500;
```

### `MAX_OWNER_SLUG_LENGTH`

```typescript
50;
```

### `MAX_IMAGE_TITLE_LENGTH`

```typescript
255;
```

### `MAX_TAG_DESCRIPTION_LENGTH`

```typescript
200;
```

### `MAX_COLOR_LENGTH`

```typescript
20;
```

### `MAX_IMAGE_TITLE_TRUNCATION`

```typescript
128;
```

### `SLUG_PATTERN`

```typescript
/^[a-z0-9-_]+$/;
```

### `OWNER_SLUG_PATTERN`

```typescript
/^[a-z0-9-_]+$/;
```

### `FILENAME_PATTERN`

```typescript
/^[a-zA-Z0-9-_. ]+$/;
```

### `SHORT_ID_LENGTH`

```typescript
6;
```

### `MAX_FILES`

```typescript
100;
```

### `MAX_BULK_IMPORT`

```typescript
20;
```

### `ALLOWED_FILE_TYPES`

```typescript
['image/*'] as const;
```

### `ACCEPTED_IMAGE_TYPES`

```typescript
[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
 ...
```

### `DEFAULT_ALBUM`

```typescript
'images';
```

### `THUMBNAIL_CONFIG`

```typescript
{
  width: 256,
  height: 192,
} as const
```

### `DEFAULT_STRIP_METADATA`

```typescript
true;
```

### `DEFAULT_EMBED_LICENSE`

```typescript
false;
```

### `MAX_CUSTOM_LICENSES`

```typescript
20;
```

### `MAX_LICENSE_NAME_LENGTH`

```typescript
100;
```

### `MAX_COPYRIGHT_NOTICE_LENGTH`

```typescript
500;
```

### `MAX_SPDX_IDENTIFIER_LENGTH`

```typescript
100;
```

### `MAX_AUTHOR_LENGTH`

```typescript
200;
```

### `DEFAULT_PRESERVE_EXTENSION`

```typescript
true;
```

### `DEFAULT_ENCRYPT`

```typescript
false;
```

### `DEFAULT_PERMISSION`

```typescript
'inherit' as const;
```

### `DEFAULT_EXPIRATION`

```typescript
'forever';
```

### `LOCKED_EXPIRATION`

```typescript
'forever';
```

### `LOCKED_EXPIRATION_MESSAGE`

```typescript
'Expiration time is currently set to Forever for all uploads on this instance.';
```

---

## Usage Limits

**Source:** [`config/src/usage-limits.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/usage-limits.ts)

### `USAGE_LIMITS`

```typescript
{
  // Allow 1% grace over limit to prevent edge case frustration
  GRACE_PERCENTAGE: 1,

  // Cache...
```

---

**Total Categories:** 29
**Total Constants:** 283
