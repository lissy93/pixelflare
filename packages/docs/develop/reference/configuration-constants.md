---
title: Configuration Constants
description: Application configuration constants and defaults
priority: 30
---

# Configuration Constants

Centralized configuration constants from the [`@pixflare/config`](https://github.com/Lissy93/pixelflare/tree/main/packages/config) package.

:::info Constants Overview
**295 constants** across **29 categories**
:::

:::tip Auto-generated
Generated from [`config/src/`](https://github.com/Lissy93/pixelflare/tree/main/packages/config/src). Run `pnpm docs:gen` to update.
:::

<!-- prettier-ignore-start -->

## About

**Source:** [`config/src/about.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/about.ts)

### `SITE`

```ts
{
  title: 'Pixelflare',
  icon: '/favicon.png',
  description:
    'Welcome to Pixelflare. The edge-powered image CDN - fast, free, and fully under your control 🌈',
  descriptionLong:
    "A high-performance, self-hosted image CDN built on Cloudflare's " +
    'edge infrastructure. Optimized for speed, security, and seamless content ' +
    'delivery with automatic image transformations, intelligent caching, ' +
    'and powerful organization features.',
}
```

### `REPO`

```ts
{
  host: 'https://github.com',
  user: 'lissy93',
  name: 'pixelflare',
}
```

### `LINKS`

```ts
{
  homepage: 'https://pixelflare.cc',
  web_ui: '',
  docs: 'https://pixelflare.cc/docs',
  api_spec: `/api/v1/docs`,
  github: `${REPO.host}/${REPO.user}/${REPO.name}`,
}
```

### `LEGAL`

```ts
{
  license: `${REPO.host}/${REPO.user}/${REPO.name}/blob/main/LICENSE`,
  security: '/security.txt',
  privacy: '/docs/legal/privacy',
  terms: '/docs/legal/terms',
}
```

### `AUTHOR`

```ts
{
  name: 'Alicia Sykes',
  github: 'https://github.com/lissy93',
  sponsor: 'https://github.com/sponsors/lissy93',
  website: 'https://aliciasykes.com',
}
```

### `LICENSE`

```ts
{
  name: 'MIT',
  url: LEGAL.license,
  author: AUTHOR.name,
  authorUrl: AUTHOR.website,
  date: new Date().getFullYear(),
}
```

### `SUPPORT`

```ts
{
  email: 'support@as93.net',
}
```

### `PROFILE`

```ts
{
  name: AUTHOR.name,
  username: '@Lissy93',
  avatar: `${AUTHOR.github}.png`,
  bio: 'I build and run free & open source, privacy-respecting apps for developers and (sometimes) humans',
  githubUrl: AUTHOR.github,
  sponsorUrl: AUTHOR.sponsor,
}
```

### `OTHER_APPS`

```ts
{
  url: 'https://lissy93.github.io',
}
```

### `GITHUB_ISSUES`

```ts
{
  url: `${REPO.host}/${REPO.user}/${REPO.name}/issues/new/choose`,
}
```

---

## AI Classification

**Source:** [`config/src/ai-classification.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/ai-classification.ts)

### `AI_MODELS`

```ts
{
  CLASSIFIER: '@cf/facebook/detr-resnet-50',
  CAPTIONER: '@cf/llava-hf/llava-1.5-7b-hf',
  EMBEDDER: '@cf/baai/bge-base-en-v1.5',
}
```

### `AI_SUPPORTED_FORMATS`

Image formats supported by AI models (DETR ResNet-50, LLaVA 1.5).

```ts
['image/jpeg', 'image/png', 'image/avif']
```

### `AI_PROCESSING`

```ts
{
  DOWNSCALE_WIDTH: 384,
  MAX_LABELS: 10,
  MIN_SCORE: 0.1,
  CAPTION_MAX_TOKENS: 48,
  CAPTION_PROMPT:
    'Describe what you see in this image. Focus only on visible elements. Be concise. Ignore any text unless it is the primary subject.',
  TIMEOUT_MS: 30000,
  BATCH_SIZE: 5,
  REANALYSIS_COOLDOWN_DAYS: 28,
}
```

### `AI_SEARCH`

```ts
{
  VECTOR_WEIGHT: 0.6,
  FTS_WEIGHT: 0.4,
  TOP_K: 50,
  EMBEDDING_DIMENSIONS: 768,
}
```

### `AI_COLORS`

```ts
{
  MAX_COLORS: 5,
  COLOR_THRESHOLD: 0.05,
  SAMPLE_SIZE: 50,
  KMEANS_ITERATIONS: 10,
}
```

### `AI_ERROR_MESSAGES`

```ts
{
  VECTORIZE_LOCAL_DEV: 'run remotely',
  AI_BINDING_MISSING: 'AI binding not available',
  WORKERS_AI_MISSING: 'Workers AI binding not available',
  CLASSIFICATION_FAILED: 'AI classification failed',
  CAPTIONING_FAILED: 'AI caption generation failed',
  ANALYSIS_INCOMPLETE:
    'AI analysis is temporarily unavailable, please try again later',
  EMBEDDING_FAILED: 'AI embedding generation failed',
  COLOR_EXTRACTION_FAILED: 'Color extraction failed',
}
```

### `AI_FEATURES`

```ts
{
  CLASSIFICATION: true,
  NSFW_DETECTION: false,
  SEMANTIC_SEARCH: true,
  COLOR_EXTRACTION: false,
}
```

---

## Analytics

**Source:** [`config/src/analytics.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/analytics.ts)

### `ANALYTICS_MAX_DAYS`

```ts
90
```

### `ANALYTICS_DEFAULT_DAYS`

```ts
30
```

### `ANALYTICS_REALTIME_ENABLED_DEFAULT`

```ts
true
```

### `ANALYTICS_BATCH_ENABLED_DEFAULT`

```ts
true
```

### `ANALYTICS_AGGREGATION_DAYS_DEFAULT`

```ts
1
```

### `ANALYTICS_DATASET_DEFAULT`

```ts
'pixflare_cdn_metrics'
```

### `ANALYTICS_DATASET`

```ts
ANALYTICS_DATASET_DEFAULT
```

### `ANALYTICS_RETENTION_DAYS_DEFAULT`

```ts
400
```

### `ANALYTICS_IMPORT_LAG_MINUTES`

```ts
10
```

### `ANALYTICS_DAY_IMPORT_DELAY_MINUTES`

```ts
60
```

### `ANALYTICS_IMPORT_CATCHUP_DAYS`

```ts
7
```

### `ANALYTICS_IMPORT_PAGE_SIZE`

```ts
10000
```

### `ANALYTICS_IMPORT_WRITE_CHUNK`

```ts
500
```

### `ANALYTICS_DIMENSION_ROLLUP_MAX_DAYS`

```ts
7
```

### `ANALYTICS_CLEANUP_CHUNK_ROWS`

```ts
5000
```

### `ANALYTICS_CLEANUP_MAX_CHUNKS`

```ts
20
```

### `ANALYTICS_UNKNOWN_COUNTRY`

```ts
'XX'
```

### `ANALYTICS_REFERRER_MAX_LENGTH`

```ts
2048
```

### `ANALYTICS_TRACK_DIRECT_REFERRER`

```ts
true
```

### `ANALYTICS_DEFAULT_REFERRER_LIMIT`

```ts
20
```

### `ANALYTICS_TOP_REFERRERS_LIMIT`

```ts
50
```

---

## API

**Source:** [`config/src/api.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/api.ts)

### `RATE_LIMITS`

Core rate limit configuration structure.

::: details Show value

```ts
{
  defaults: {
    authenticated: 1000,
    public: 60,
  },
  scopeMultipliers: {
    read: 2,
    write: 1,
    admin: 1,
  },
  planMultipliers: {
    free: 1,
    starter: 10,
    pro: 100,
  },
  uploads: {
    burst: 10,
    window: 60000,
    daily: 1000,
  },
  analytics: {
    base: 100,
    window: 60000,
  },
  cdn: {
    variantMiss: 1000,
    window: 60000,
  },
  customTransform: {
    limit: 10,
    window: 60000,
    maxVariantsPerImage: 100,
  },
  publicEndpoint: {
    limit: 60,
    window: 60000,
  },
  webhookTest: {
    limit: 5,
    window: 60000,
  },
  cache: {
    planTierTtl: 300,
    minBucketTtl: 60,
  },
}
```

:::

### `RATE_LIMIT_UPLOAD_BURST`

```ts
RATE_LIMITS.uploads.burst
```

### `RATE_LIMIT_UPLOAD_WINDOW_MS`

```ts
RATE_LIMITS.uploads.window
```

### `RATE_LIMIT_UPLOAD_DAILY`

```ts
RATE_LIMITS.uploads.daily
```

### `RATE_LIMIT_CDN_VARIANT_MISS`

```ts
RATE_LIMITS.cdn.variantMiss
```

### `RATE_LIMIT_PUBLIC_ENDPOINT`

```ts
RATE_LIMITS.publicEndpoint.limit
```

### `RATE_LIMIT_PUBLIC_ENDPOINT_WINDOW_MS`

```ts
RATE_LIMITS.publicEndpoint.window
```

### `RATE_LIMIT_MIN_TTL_SECONDS`

```ts
RATE_LIMITS.cache.minBucketTtl
```

### `RATE_LIMIT_MULTIPLIER_FREE`

```ts
RATE_LIMITS.planMultipliers.free
```

### `RATE_LIMIT_MULTIPLIER_STARTER`

```ts
RATE_LIMITS.planMultipliers.starter
```

### `RATE_LIMIT_MULTIPLIER_PRO`

```ts
RATE_LIMITS.planMultipliers.pro
```

### `RATE_LIMIT_PLAN_CACHE_TTL_SECONDS`

```ts
RATE_LIMITS.cache.planTierTtl
```

### `RATE_LIMIT_WINDOW_MS`

```ts
RATE_LIMITS.cdn.window
```

### `RATE_LIMIT_CDN_MAX`

```ts
RATE_LIMITS.cdn.variantMiss
```

### `CUSTOM_TRANSFORM_RATE_LIMIT`

```ts
RATE_LIMITS.customTransform.limit
```

### `CUSTOM_TRANSFORM_RATE_LIMIT_WINDOW_MS`

```ts
RATE_LIMITS.customTransform.window
```

### `MAX_CUSTOM_VARIANTS_PER_IMAGE`

```ts
RATE_LIMITS.customTransform.maxVariantsPerImage
```

### `API_KEY_PREFIX`

```ts
'pxf_'
```

### `API_KEY_LENGTH`

```ts
32
```

### `MAX_API_KEY_EXPIRATION_DAYS`

```ts
365
```

### `MAX_API_KEY_NAME_LENGTH`

```ts
100
```

### `DEFAULT_RANDOM_ID_LENGTH`

```ts
16
```

### `MS_PER_SECOND`

Time constants.

```ts
1000
```

### `MS_PER_MINUTE`

```ts
60 * MS_PER_SECOND
```

### `MS_PER_HOUR`

```ts
60 * MS_PER_MINUTE
```

### `MS_PER_DAY`

```ts
24 * MS_PER_HOUR
```

### `AUTO_COMPLETE_LOCK_TTL_SEC`

```ts
120
```

### `AUTO_COMPLETE_RETRY_DELAY_MS`

```ts
250
```

### `METADATA_REFRESH_RETRY_COUNT`

```ts
3
```

### `METADATA_REFRESH_RETRY_DELAY_MS`

```ts
50
```

### `LAST_ACCESSED_THROTTLE_TTL_SEC`

```ts
3600
```

### `LOG_REQUEST_ID_LENGTH`

```ts
8
```

### `SLOW_REQUEST_THRESHOLD_MS`

```ts
1500
```

---

## Audit

**Source:** [`config/src/audit.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/audit.ts)

### `AUDIT_LOG`

```ts
{
  ENABLED_DEFAULT: true,
  RETENTION_DAYS: 30,
  BATCH_WRITE_DELAY_MS: 100,
  MAX_METADATA_LENGTH: 500,
}
```

---

## Auth

**Source:** [`config/src/auth.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/auth.ts)

### `DEFAULT_NO_AUTH_OWNER`

Default owner username when authentication is disabled.

```ts
'admin'
```

### `MAX_OWNER_USERNAME_LENGTH`

Owner username constraints.

```ts
24
```

### `OWNER_USERNAME_HASH_LENGTH`

```ts
8
```

### `OWNER_USERNAME_PREFIX_LENGTH`

```ts
16
```

---

## Billing

**Source:** [`config/src/billing.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/billing.ts)

### `BILLING`

::: details Show value

```ts
{
  STRIPE: {
    API_VERSION: '2026-10-28.endive',
    PRICES: {
      STARTER_MONTHLY: 'price_1Sg72uGhjQljVLzv8lLWAKEN',
      STARTER_ANNUAL: 'price_1Sg72uGhjQljVLzvPE7LwaYY',
      PRO_MONTHLY: 'price_1Sg7IBGhjQljVLzvCKXPu3Kw',
      PRO_ANNUAL: 'price_1Sg7IBGhjQljVLzvNMoWzH67',
    },
  },
  PLANS: {
    free: {
      name: 'Free',
      MAX_IMAGES: 100,
      price_monthly_usd: 0,
      price_annual_usd: 0,
      features: [
        '100 images',
        'Basic image variants',
        'CDN delivery',
        'Community support',
      ],
    },
    sponsor: {
      name: 'GitHub Sponsor',
      MAX_IMAGES: 1000,
      price_monthly_usd: 0,
      price_annual_usd: 0,
      features: [
        '1,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Email support',
        'Advanced analytics',
        'Granted as GitHub Sponsor benefit',
      ],
    },
    starter: {
      name: 'Starter',
      MAX_IMAGES: 1000,
      price_monthly_usd: 5,
      price_annual_usd: 50,
      stripe_price_monthly: 'price_1Sg72uGhjQljVLzv8lLWAKEN',
      stripe_price_annual: 'price_1Sg72uGhjQljVLzvPE7LwaYY',
      features: [
        '1,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Email support',
        'Advanced analytics',
      ],
    },
    pro: {
      name: 'Pro',
      MAX_IMAGES: 25000,
      price_monthly_usd: 25,
      price_annual_usd: 250,
      stripe_price_monthly: 'price_1Sg7IBGhjQljVLzvCKXPu3Kw',
      stripe_price_annual: 'price_1Sg7IBGhjQljVLzvNMoWzH67',
      features: [
        '25,000 images',
        'All image variants',
        'CDN delivery',
        'Custom domains',
        'Priority support',
        'Advanced analytics',
      ],
    },
  },
  SUBSCRIPTION_STATUS: {
    ACTIVE: 'active',
    PAST_DUE: 'past_due',
    CANCELED: 'canceled',
    INCOMPLETE: 'incomplete',
    INCOMPLETE_EXPIRED: 'incomplete_expired',
    TRIALING: 'trialing',
    UNPAID: 'unpaid',
  },
  WEBHOOK_EVENTS: {
    SUBSCRIPTION_CREATED: 'customer.subscription.created',
    SUBSCRIPTION_UPDATED: 'customer.subscription.updated',
    SUBSCRIPTION_DELETED: 'customer.subscription.deleted',
    PAYMENT_FAILED: 'invoice.payment_failed',
    PAYMENT_SUCCEEDED: 'invoice.payment_succeeded',
  },
  CHECKOUT: {
    SUCCESS_PATH: '/app/settings/usage?success=true',
    CANCEL_PATH: '/app/settings/usage?canceled=true',
  },
}
```

:::

---

## Cleanup

**Source:** [`config/src/cleanup.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/cleanup.ts)

### `ORPHANED_UPLOAD_RETENTION_HOURS`

Number of hours to retain orphaned uploads (uploaded=0) before cleanup.

```ts
24
```

---

## Custom Domains

**Source:** [`config/src/custom-domains.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-domains.ts)

### `SUBDOMAIN_REGEX`

```ts
/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i
```

### `MAX_HOSTNAME_LENGTH`

```ts
253
```

### `MIN_HOSTNAME_LENGTH`

```ts
3
```

### `MAX_LABEL_LENGTH`

```ts
63
```

### `VERIFICATION_POLL_INTERVAL_MS`

```ts
30000
```

### `VERIFICATION_MAX_RETRIES`

```ts
40
```

### `VERIFICATION_TIMEOUT_MS`

```ts
1200000
```

### `HOSTNAME_CACHE_TTL_SECONDS`

```ts
3600
```

### `HOSTNAME_CACHE_KEY_PREFIX`

```ts
'custom_domain:'
```

### `MAX_CUSTOM_DOMAINS`

```ts
99
```

### `DEFAULT_SSL_MODE`

```ts
'flexible'
```

### `VERIFICATION_METHODS`

```ts
['txt', 'http']
```

### `FORBIDDEN_SUBDOMAINS`

```ts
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
  'root',
  'api',
  'app',
  'web',
  'cloudflare',
  'cloudflare-dns',
  'wpad',
  'autodiscover',
]
```

### `ERROR_MESSAGES`

```ts
{
  INVALID_FORMAT: 'Hostname must be a valid subdomain (e.g., cdn.example.com)',
  APEX_NOT_SUPPORTED:
    'Root/apex domains are not supported. Please use a subdomain (e.g., cdn.example.com)',
  TOO_SHORT: `Hostname must be at least ${MIN_HOSTNAME_LENGTH} characters`,
  TOO_LONG: `Hostname must not exceed ${MAX_HOSTNAME_LENGTH} characters`,
  FORBIDDEN_SUBDOMAIN: 'This subdomain is reserved and cannot be used',
  ALREADY_EXISTS: 'This domain is already in use',
  VERIFICATION_FAILED:
    'Domain verification failed. Please check your DNS records.',
  VERIFICATION_TIMEOUT:
    'Domain verification timed out. Please check your DNS records and try again.',
  CF_API_ERROR: 'Failed to communicate with Cloudflare API',
  FEATURE_DISABLED: 'Custom domains feature is not enabled',
  INSTANCE_LIMIT_REACHED: `This instance has reached the maximum limit of ${MAX_CUSTOM_DOMAINS} custom domains. Please contact your administrator.`,
}
```

---

## Custom Transform Fields

**Source:** [`config/src/custom-transform-fields.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-fields.ts)

### `CUSTOM_TRANSFORM_FIELDS`

::: details Show value

```ts
[
  {
    key: 'w',
    label: 'Width (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 4096,
    cols: 3,
    tooltip: 'Target width in pixels. Leave empty to maintain aspect ratio.',
  },
  {
    key: 'h',
    label: 'Height (px)',
    type: 'number',
    placeholder: 'Auto',
    min: 1,
    max: 4096,
    cols: 3,
    tooltip: 'Target height in pixels. Leave empty to maintain aspect ratio.',
  },
  {
    key: 'fit',
    label: 'Fit Mode',
    type: 'select',
    options: [
      { value: '', label: 'Default' },
      { value: 'scale-down', label: 'Scale Down' },
      { value: 'contain', label: 'Contain' },
      { value: 'cover', label: 'Cover' },
      { value: 'crop', label: 'Crop' },
      { value: 'pad', label: 'Pad' },
      { value: 'squeeze', label: 'Squeeze' },
    ],
    cols: 3,
    tooltip: 'How the image should be resized to fit the specified dimensions.',
  },
  {
    key: 'g',
    label: 'Gravity',
    type: 'select',
    options: [
      { value: '', label: 'Auto' },
      { value: 'center', label: 'Center' },
      { value: 'face', label: 'Face' },
      { value: 'top', label: 'Top' },
      { value: 'bottom', label: 'Bottom' },
      { value: 'left', label: 'Left' },
      { value: 'right', label: 'Right' },
    ],
    cols: 3,
    tooltip:
      'Focus point for cropping. Face detection automatically focuses on detected faces.',
  },
  {
    key: 'trim',
    label: 'Trim Margins',
    type: 'text',
    placeholder: 'top;right;bottom;left (e.g., 10;10;10;10)',
    cols: 6,
    tooltip:
      'Crop pixels from the edges. Format: top:N,right:N,bottom:N,left:N',
  },
  {
    type: 'separator',
    label: 'Orientation',
  },
  {
    key: 'r',
    label: 'Rotation',
    type: 'segmented',
    options: [
      { value: '', label: '0°' },
      { value: '90', label: '90°' },
      { value: '180', label: '180°' },
      { value: '270', label: '270°' },
    ],
    cols: 3,
    tooltip: 'Rotate the image clockwise by the specified degrees.',
  },
  {
    key: 'flip',
    label: 'Flip',
    type: 'toggleGroup',
    options: [
      { value: 'h', label: 'Horizontal', icon: 'FlipHorizontal2' },
      { value: 'v', label: 'Vertical', icon: 'FlipVertical2' },
    ],
    cols: 3,
    tooltip: 'Mirror the image horizontally and/or vertically.',
  },
  {
    type: 'separator',
    label: 'Color & Effects',
  },
  {
    key: 'br',
    label: 'Brightness (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip:
      'Adjust brightness. 1.0 is normal, below darkens, above brightens.',
  },
  {
    key: 'co',
    label: 'Contrast (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip:
      'Adjust contrast. 1.0 is normal, below reduces, above increases contrast.',
  },
  {
    key: 'sat',
    label: 'Saturation (0-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip:
      'Adjust color saturation. 0 is grayscale, 1.0 is normal, 2.0 is highly saturated.',
  },
  {
    key: 'gam',
    label: 'Gamma (0.5-2.0)',
    type: 'number',
    placeholder: '1.0',
    min: 0.5,
    max: 2.0,
    step: 0.1,
    cols: 2,
    tooltip:
      'Adjust gamma correction. Values below 1.0 darken, above 1.0 brighten midtones.',
  },
  {
    key: 'sharpen',
    label: 'Sharpen (0-10)',
    type: 'number',
    placeholder: '0',
    min: 0,
    max: 10,
    cols: 2,
    tooltip: 'Sharpen the image. Higher values increase sharpness.',
  },
  {
    key: 'blur',
    label: 'Blur (1-250)',
    type: 'number',
    placeholder: '0',
    min: 1,
    max: 250,
    cols: 2,
    tooltip: 'Apply Gaussian blur. Higher values create more blur.',
  },
  {
    type: 'separator',
    label: 'Background',
  },
  {
    key: 'segment',
    label: 'Background Removal',
    type: 'toggle',
    cols: 3,
    tooltip:
      'Use AI to automatically remove the background, making it transparent.',
  },
  {
    key: 'bg',
    label: 'Background Color',
    type: 'color',
    placeholder: 'transparent',
    cols: 3,
    tooltip:
      'Fill transparent areas or add padding with this color (hex format).',
  },
  {
    type: 'separator',
    label: 'Output',
  },
  {
    key: 'f',
    label: 'Format',
    type: 'select',
    options: [
      { value: '', label: 'Auto' },
      { value: 'avif', label: 'AVIF' },
      { value: 'webp', label: 'WebP' },
      { value: 'jpeg', label: 'JPEG' },
      { value: 'baseline-jpeg', label: 'Baseline JPEG' },
      { value: 'png', label: 'PNG' },
    ],
    cols: 3,
    tooltip:
      'Output image format. Auto selects the best format based on browser support.',
  },
  {
    key: 'meta',
    label: 'Metadata',
    type: 'select',
    options: [
      { value: '', label: 'None (Strip All)' },
      { value: 'copyright', label: 'Keep Copyright Only' },
      { value: 'keep', label: 'Keep All Metadata' },
    ],
    cols: 3,
    tooltip: 'Control whether EXIF metadata is preserved in the output image.',
  },
  {
    key: 'q',
    label: 'Quality',
    type: 'range',
    placeholder: '85',
    min: 1,
    max: 100,
    step: 1,
    cols: 6,
    showValue: true,
    tooltip:
      'Compression quality (1-100). Higher values mean better quality but larger file size.',
  },
]
```

:::

---

## Custom Transform Params

**Source:** [`config/src/custom-transform-params.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/custom-transform-params.ts)

### `MAX_DIMENSION`

```ts
4096
```

### `MIN_DIMENSION`

```ts
1
```

### `COLOR_FACTOR_MIN`

```ts
0.5
```

### `COLOR_FACTOR_MAX`

```ts
2.0
```

### `SATURATION_MIN`

```ts
0
```

### `SATURATION_MAX`

```ts
2.0
```

### `CUSTOM_PARAM_KEYS`

```ts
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
  'sat',
  'gam',
  'r',
  'flip',
  'bg',
  'meta',
  'segment',
]
```

---

## Deletion

**Source:** [`config/src/deletion.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/deletion.ts)

### `DELETION_RETENTION_DAYS`

```ts
30
```

### `DELETION_CLEANUP_INTERVAL_HOURS`

```ts
24
```

---

## Encryption

**Source:** [`config/src/encryption.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/encryption.ts)

### `ENCRYPTION_ALGORITHM`

Encryption algorithm used for both TMK and CEK wrapping and image content encryption.

```ts
'AES-GCM'
```

### `KEY_LENGTH_BYTES`

Key length in bytes for TMK and CEK (256-bit).

```ts
32
```

### `IV_LENGTH_BYTES`

Initialization vector length in bytes for AES-GCM (96-bit/12-byte is standard).

```ts
12
```

### `TAG_LENGTH_BYTES`

Authentication tag length in bytes for AES-GCM.

```ts
16
```

### `TMK_KV_PREFIX`

KV namespace key prefix for wrapped TMKs: tmk:{owner}:v{version}.

```ts
'tmk'
```

### `DEFAULT_TMK_VERSION`

Default TMK version for new users.

```ts
1
```

### `MAX_TMK_VERSION`

Maximum TMK version allowed (prevents runaway rotation).

```ts
1000
```

### `TMK_KV_EXPIRATION_SECONDS`

KV expiration for TMKs (never expire, set to undefined).

```ts
undefined
```

### `DEFAULT_ACCESS_TOKEN_EXPIRY_SECONDS`

Default access token lifetime in seconds (1 hour).

```ts
3600
```

### `MIN_ACCESS_TOKEN_EXPIRY_SECONDS`

Minimum access token lifetime in seconds (5 minutes).

```ts
300
```

### `MAX_ACCESS_TOKEN_EXPIRY_SECONDS`

Maximum access token lifetime in seconds (7 days).

```ts
7 * 24 * 3600
```

### `ACCESS_TOKEN_ALGORITHM`

Access token HMAC algorithm.

```ts
'HMAC'
```

### `ACCESS_TOKEN_SEPARATOR`

Access token separator for components (imageId|variant|expiresAt|kver).

```ts
'|'
```

### `BUNDLE_KDF`

Key derivation function for bundle encryption.

```ts
'PBKDF2'
```

### `BUNDLE_KDF_ITERATIONS`

KDF iterations for PBKDF2 (100,000 is OWASP minimum for 2023).

```ts
100000
```

### `BUNDLE_KDF_HASH`

KDF hash algorithm for PBKDF2.

```ts
'SHA-256'
```

### `BUNDLE_SALT_LENGTH_BYTES`

Salt length for bundle KDF in bytes.

```ts
16
```

### `ENCRYPTION_METADATA_VERSION`

Current metadata schema version.

```ts
1
```

### `MAX_TMK_ROTATIONS_PER_HOUR`

Max TMK rotations per user per hour.

```ts
5
```

### `MAX_BUNDLE_EXPORTS_PER_HOUR`

Max bundle exports per user per hour.

```ts
10
```

### `MAX_TOKEN_GENERATIONS_PER_IMAGE_PER_MINUTE`

Max access token generations per image per minute.

```ts
20
```

### `CRYPTO_EVENT_TYPES`

```ts
{
  TMK_CREATE: 'tmk_create',
  TMK_ROTATE: 'tmk_rotate',
  IMG_ENCRYPT: 'img_encrypt',
  BUNDLE_EXPORT: 'bundle_export',
  TOKEN_GENERATE: 'token_generate',
}
```

---

## Headers

**Source:** [`config/src/headers.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/headers.ts)

### `CACHE_CONTROL_IMMUTABLE`

Tells browsers and CDN to cache response for x amount of time (1 year here), and to treat it as immutable (because it won't change).

```ts
'public, max-age=31536000, immutable'
```

### `CACHE_CONTROL_PRIVATE`

Prevent caching for private or user-specific content.

```ts
'private, no-cache, must-revalidate'
```

### `CACHE_CONTROL_VARIANT_PENDING`

Used if the image variant is still being generated, server responds pending for 1 hour.

```ts
'public, max-age=3600'
```

### `CACHE_CONTROL_NO_STORE`

Prevent all caching, used for private API responses.

```ts
'no-store, no-cache, must-revalidate, proxy-revalidate'
```

### `CACHE_CONTROL_NOT_FOUND`

If an image isn't found, then cache that 404 response for 5 minutes.

```ts
'public, max-age=300'
```

### `CORS_ALLOW_ALL_ORIGINS`

This determines which origins (websites) can make requests to the CDN images.

```ts
'*'
```

### `CORS_CDN_METHODS`

CORS to only allow fetching methods from frontend websites via API.

```ts
'GET, HEAD, OPTIONS'
```

### `CORS_API_METHODS`

Allowed HTTP methods for CORS requests to API routes.

```ts
'GET, POST, PUT, PATCH, DELETE, OPTIONS'
```

### `CORS_ALLOWED_HEADERS`

Specifies which HTTP headers browsers are allowed to send in CORS requests.

```ts
'Content-Type, Authorization'
```

### `CORS_MAX_AGE`

Determines how long (in seconds) browsers should cache CORS preflight responses.

```ts
'86400'
```

### `X_CONTENT_TYPE_OPTIONS`

Prevents browsers from MIME-sniffing (guessing content types), so they're forced to respect the Content-Type header instead.

```ts
'nosniff'
```

### `X_FRAME_OPTIONS_DENY`

Prevents API routes from being embedded in iframes/frames/objects, because that would open you up to clickjacking attacks.

```ts
'DENY'
```

### `X_FRAME_OPTIONS_SAMEORIGIN`

Allows certain pages to be embedded if host is the same origin.

```ts
'SAMEORIGIN'
```

### `REFERRER_POLICY`

This controls how much referrer information is sent when users navigate away from your site.

```ts
'strict-origin-when-cross-origin'
```

### `PERMISSIONS_POLICY`

Disable the browser features that we definitely don't need access to.

```ts
'geolocation=(), microphone=(), camera=()'
```

### `STRICT_TRANSPORT_SECURITY`

Prevent non-HTTPS connections to the site (for 1 year).

```ts
'max-age=31536000; includeSubDomains; preload'
```

### `CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN`

Allows for images to be served to any origin.

```ts
'cross-origin'
```

### `CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN`

Again, prevent the API from being called from any origin other than main site.

```ts
'same-origin'
```

### `CROSS_ORIGIN_EMBEDDER_POLICY`

Requires that the cross-origin resources get explicitly opt-in to being loaded.

```ts
'require-corp'
```

### `CROSS_ORIGIN_OPENER_POLICY`

To isolate current page from any pages which opened it (via js or href).

```ts
'same-origin'
```

### `CSP_API`

Blocks all content loading for API routes (except /docs), because the API returns JSON only.

```ts
"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
```

### `CSP_CDN`

For the CDN routes, allow images and inline styles only (no scripts).

```ts
"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'"
```

### `CSP_API_DOCS`

This one is just for the API docs route, as we allow Scalar assets from jsdelivr.

```ts
"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://cdn.jsdelivr.net https://fonts.gstatic.com https://fonts.scalar.com; connect-src 'self' https://cdn.jsdelivr.net;"
```

### `CSP_AUTHJS`

Content Security Policy for Auth.js routes (/auth/*).

```ts
"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https://authjs.dev; font-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'self';"
```

### `CONTENT_DISPOSITION_INLINE`

Tell browser to display images inline (instead of downloading as file).

```ts
'inline'
```

### `CONTENT_DISPOSITION_ATTACHMENT`

Tells browsers to download as a file, instead of displaying inline (for download endpoints).

```ts
'attachment'
```

### `X_REQUEST_ID`

The name of the header used for request tracing IDs, we use this for logging and debugging.

```ts
'X-Request-ID'
```

### `X_MOCK_AUTH`

Name of the custom header for bypassing auth, used for dev and the testing environment.

```ts
'X-Mock-Auth'
```

### `X_VARIANT_STATUS`

Header name for variant generation status.

```ts
'X-Variant-Status'
```

### `X_IMAGE_ID`

Header name for the image ID for CDN responses.

```ts
'X-Image-ID'
```

### `PRAGMA_NO_CACHE`

```ts
'no-cache'
```

### `EXPIRES_IMMEDIATE`

```ts
'0'
```

### `SECURITY_HEADERS_API`

Headers for the API responses.

```ts
{
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'X-Frame-Options': X_FRAME_OPTIONS_DENY,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_SAME_ORIGIN,
}
```

### `SECURITY_HEADERS_CDN`

Security headers for the CDN responses.

```ts
{
  'X-Content-Type-Options': X_CONTENT_TYPE_OPTIONS,
  'Referrer-Policy': REFERRER_POLICY,
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Cross-Origin-Resource-Policy': CROSS_ORIGIN_RESOURCE_POLICY_CROSS_ORIGIN,
}
```

### `SECURITY_HEADERS`

```ts
SECURITY_HEADERS_API
```

### `CORS_HEADERS_CDN`

CORS headers for the CDN responses.

```ts
{
  'Access-Control-Allow-Origin': CORS_ALLOW_ALL_ORIGINS,
  'Access-Control-Allow-Methods': CORS_CDN_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
}
```

### `CORS_HEADERS_API_PREFLIGHT`

CORS headers for API preflight responses.

```ts
{
  'Access-Control-Allow-Methods': CORS_API_METHODS,
  'Access-Control-Allow-Headers': CORS_ALLOWED_HEADERS,
  'Access-Control-Max-Age': CORS_MAX_AGE,
  'Access-Control-Allow-Credentials': 'true',
}
```

### `NO_CACHE_HEADERS`

Headers for responses that should not ever be cached.

```ts
{
  'Cache-Control': CACHE_CONTROL_NO_STORE,
  Pragma: PRAGMA_NO_CACHE,
  Expires: EXPIRES_IMMEDIATE,
}
```

### `CLIENT_HINT_HEADERS`

Client Hints headers for enabling browser-aware optimizations.

```ts
{
  'Accept-CH': 'Sec-CH-DPR, Sec-CH-Viewport-Width, Sec-CH-Width',
  'Critical-CH': 'Sec-CH-DPR',
  'Permissions-Policy':
    'ch-dpr=(self), ch-viewport-width=(self), ch-width=(self)',
}
```

### `HSTS_HEADER`

```ts
STRICT_TRANSPORT_SECURITY
```

---

## Image Formats

**Source:** [`config/src/image-formats.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-formats.ts)

### `VALID_IMAGE_FORMATS`

Valid image format extensions for URL-based conversion.

```ts
['webp', 'avif', 'png', 'jpg', 'jpeg']
```

### `CONVERTIBLE_IMAGE_FORMATS`

Formats that Cloudflare Image Resizing supports as OUTPUT formats for conversion.

```ts
['webp', 'avif', 'jpg', 'jpeg']
```

### `AVIF_SIZE_LIMITS`

Cloudflare Image Resizing size limits for AVIF encoding.

```ts
{
  EXPLICIT_REQUEST_MAX: 1600,
  STANDARD_MAX: 1200,
  HIGH_LOAD_MAX: 640,
}
```

### `IMAGE_FORMAT_MIME_TYPES`

MIME type mappings for URL-safe image formats.

```ts
{
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}
```

---

## Image Transforms

**Source:** [`config/src/image-transforms.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-transforms.ts)

### `IMAGE_FIT_MODES`

How the image should be resized to fit the dimensions.

```ts
['scale-down', 'contain', 'cover', 'crop', 'pad', 'squeeze']
```

### `DEFAULT_FIT_MODE`

Default fit mode for transformations.

```ts
'scale-down'
```

### `IMAGE_FORMATS`

Output image format.

```ts
[
  'avif',
  'webp',
  'jpeg',
  'baseline-jpeg',
  'png',
  'png-force',
  'svg',
  'json',
]
```

### `DEFAULT_IMAGE_FORMAT`

Default output format.

```ts
undefined
```

### `IMAGE_GRAVITY_PRESETS`

Where to focus when cropping.

```ts
['auto', 'face', 'left', 'right', 'top', 'bottom', 'center']
```

### `DEFAULT_GRAVITY`

Default gravity for cropping.

```ts
'auto'
```

### `IMAGE_QUALITY_PRESETS`

Quality presets for different use cases.

```ts
{
  max: 100,
  high: 90,
  default: 85,
  medium: 75,
  low: 60,
  min: 40,
}
```

### `IMAGE_QUALITY_MIN`

Quality range (1-100).

```ts
1
```

### `IMAGE_QUALITY_MAX`

```ts
100
```

### `DEFAULT_IMAGE_QUALITY`

Default quality.

```ts
IMAGE_QUALITY_PRESETS.default
```

### `IMAGE_METADATA_OPTIONS`

How to handle image metadata (EXIF, etc.).

```ts
['none', 'copyright', 'keep']
```

### `DEFAULT_METADATA_OPTION`

Default metadata handling (strip for privacy/size).

```ts
'none'
```

### `IMAGE_ROTATION_ANGLES`

Allowed rotation angles (degrees clockwise).

```ts
[0, 90, 180, 270]
```

### `IMAGE_FLIP_OPTIONS`

Flip directions.

```ts
['h', 'v', 'hv']
```

### `BLUR_MIN`

Blur radius range.

```ts
1
```

### `BLUR_MAX`

```ts
250
```

### `SHARPEN_MIN`

Sharpen range.

```ts
0
```

### `SHARPEN_MAX`

```ts
10
```

### `COLOR_FACTOR_DEFAULT`

Color adjustment factor (1.0 = no change).

```ts
1.0
```

### `IMAGE_SIZE_LIMITS`

Maximum allowed dimensions.

```ts
{
  minDimension: 1,
  maxWidth: 4096,
  maxHeight: 4096,
  maxDpr: 3,
}
```

### `DEFAULT_DPR`

Default DPR.

```ts
1
```

### `DEFAULT_TRANSFORM_OPTIONS`

Default transformation options applied to all variants.

```ts
{
  fit: DEFAULT_FIT_MODE,
  format: DEFAULT_IMAGE_FORMAT,
  quality: DEFAULT_IMAGE_QUALITY,
  metadata: DEFAULT_METADATA_OPTION,
}
```

---

## Image Variants

**Source:** [`config/src/image-variants.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/image-variants.ts)

### `VARIANT_PRESETS`

Available image variant presets.

```ts
[
  'original',
  'w128',
  'w256',
  'w512',
  'w1024',
  'w1536',
  'w2048',
  'thumb',
  'og-image',
]
```

### `DEFAULT_VARIANT`

Default variant served when no variant is specified.

```ts
'original'
```

### `VARIANT_CONFIG`

Variant configuration mapping.

::: details Show value

```ts
{
  original: {
    description: 'Original image (no transformation)',
    label: 'Original - Full resolution',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
    },
  },
  w128: {
    description: 'Max width 128px',
    label: 'Tiny - 128px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 128,
      fit: 'scale-down',
    },
  },
  w256: {
    description: 'Max width 256px',
    label: 'Small - 256px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 256,
      fit: 'scale-down',
    },
  },
  w512: {
    description: 'Max width 512px',
    label: 'Medium - 512px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 512,
      fit: 'scale-down',
    },
  },
  w1024: {
    description: 'Max width 1024px',
    label: 'Large - 1024px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1024,
      fit: 'scale-down',
    },
  },
  w1536: {
    description: 'Max width 1536px',
    label: 'X-Large - 1536px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1536,
      fit: 'scale-down',
    },
  },
  w2048: {
    description: 'Max width 2048px',
    label: 'XX-Large - 2048px',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 2048,
      fit: 'scale-down',
    },
  },
  thumb: {
    description: 'Square thumbnail 128×128',
    label: 'Thumbnail - 128×128',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 128,
      height: 128,
      fit: 'cover',
      gravity: 'auto',
    },
  },
  'og-image': {
    description: 'Social media card 1200×630',
    label: 'Social - 1200×630',
    transform: {
      ...DEFAULT_TRANSFORM_OPTIONS,
      width: 1200,
      height: 630,
      fit: 'cover',
      gravity: 'auto',
    },
  },
}
```

:::

---

## Licenses

**Source:** [`config/src/licenses.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/licenses.ts)

### `LICENSES`

Available image licenses.

::: details Show value

```ts
[
  {
    key: 'none',
    name: 'None',
    description: 'No license specified; defaults to full copyright protection.',
  },
  {
    key: 'all-rights-reserved',
    name: 'All Rights Reserved',
    description:
      'Creator retains all rights; no reuse without explicit permission.',
    metadata: {
      usageTerms: 'All rights reserved. No reuse without explicit permission.',
      attributionRequired: false,
      commercialUse: false,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'cc0',
    name: 'CC0 (Public Domain)',
    description:
      'Waives all rights; free use, modification, distribution, no attribution required.',
    metadata: {
      fullName: 'CC0 1.0 Universal (Public Domain Dedication)',
      usageTerms: 'This work is dedicated to the public domain under CC0 1.0.',
      spdxIdentifier: 'CC0-1.0',
      webStatementUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      attributionRequired: false,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'pd',
    name: 'Public Domain',
    description: 'No copyright; unrestricted use by anyone.',
    metadata: {
      usageTerms: 'This work is in the public domain. No restrictions on use.',
      attributionRequired: false,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by',
    name: 'CC BY',
    description: 'Reuse, remix, commercial OK; requires attribution.',
    metadata: {
      fullName: 'Creative Commons Attribution 4.0 International',
      usageTerms: 'Licensed under CC BY 4.0. Attribution required.',
      spdxIdentifier: 'CC-BY-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-sa',
    name: 'CC BY-SA',
    description: 'Like CC BY; derivatives must use same license.',
    metadata: {
      fullName: 'Creative Commons Attribution-ShareAlike 4.0 International',
      usageTerms:
        'Licensed under CC BY-SA 4.0. Attribution and share-alike required.',
      spdxIdentifier: 'CC-BY-SA-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
  {
    key: 'cc-by-nc',
    name: 'CC BY-NC',
    description: 'Like CC BY; non-commercial use only.',
    metadata: {
      fullName: 'Creative Commons Attribution-NonCommercial 4.0 International',
      usageTerms:
        'Licensed under CC BY-NC 4.0. Non-commercial use only, attribution required.',
      spdxIdentifier: 'CC-BY-NC-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-nc-sa',
    name: 'CC BY-NC-SA',
    description: 'Like CC BY-NC; derivatives must use same license.',
    metadata: {
      fullName:
        'Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International',
      usageTerms:
        'Licensed under CC BY-NC-SA 4.0. Non-commercial, attribution and share-alike required.',
      spdxIdentifier: 'CC-BY-NC-SA-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
  {
    key: 'cc-by-nd',
    name: 'CC BY-ND',
    description: 'Like CC BY; no derivatives allowed.',
    metadata: {
      fullName: 'Creative Commons Attribution-NoDerivatives 4.0 International',
      usageTerms:
        'Licensed under CC BY-ND 4.0. No derivatives, attribution required.',
      spdxIdentifier: 'CC-BY-ND-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nd/4.0/',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'cc-by-nc-nd',
    name: 'CC BY-NC-ND',
    description: 'Like CC BY-ND; non-commercial use only.',
    metadata: {
      fullName:
        'Creative Commons Attribution-NonCommercial-NoDerivatives 4.0 International',
      usageTerms:
        'Licensed under CC BY-NC-ND 4.0. Non-commercial, no derivatives, attribution required.',
      spdxIdentifier: 'CC-BY-NC-ND-4.0',
      webStatementUrl: 'https://creativecommons.org/licenses/by-nc-nd/4.0/',
      attributionRequired: true,
      commercialUse: false,
      derivativesAllowed: false,
      shareAlike: false,
    },
  },
  {
    key: 'mit',
    name: 'MIT',
    description:
      'Permissive; reuse with copyright notice (applicable for developer assets).',
    metadata: {
      fullName: 'MIT License',
      usageTerms:
        'Licensed under the MIT License. Reuse permitted with copyright notice.',
      spdxIdentifier: 'MIT',
      webStatementUrl: 'https://opensource.org/licenses/MIT',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'apache-2.0',
    name: 'Apache 2.0',
    description:
      'Permissive; reuse with notice and patent grant (for code-related images).',
    metadata: {
      fullName: 'Apache License 2.0',
      usageTerms:
        'Licensed under Apache 2.0. Reuse permitted with notice and patent grant.',
      spdxIdentifier: 'Apache-2.0',
      webStatementUrl: 'https://www.apache.org/licenses/LICENSE-2.0',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: false,
    },
  },
  {
    key: 'gpl-3.0',
    name: 'GPL 3.0',
    description:
      'Copyleft; derivatives must be GPL (for open-source contexts).',
    metadata: {
      fullName: 'GNU General Public License v3.0',
      usageTerms:
        'Licensed under GPL 3.0. Copyleft — derivatives must also be GPL.',
      spdxIdentifier: 'GPL-3.0-only',
      webStatementUrl: 'https://www.gnu.org/licenses/gpl-3.0.html',
      attributionRequired: true,
      commercialUse: true,
      derivativesAllowed: true,
      shareAlike: true,
    },
  },
]
```

:::

### `LICENSE_KEYS`

All valid license keys (for validation).

```ts
LICENSES.map((l) => l.key)
```

---

## Logging

**Source:** [`config/src/logging.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/logging.ts)

### `VERY_SLOW_REQUEST_THRESHOLD_MS`

Very slow request threshold in milliseconds.

```ts
5000
```

### `ERROR_CAUSE_MAX_DEPTH`

How many levels of error.cause to follow when logging or classifying an error.

```ts
5
```

### `LOG_SAMPLING_RATES`

Log sampling rates for different environments.

```ts
{
  development: 1.0,
  production: 0.1,
  testing: 0,
}
```

### `LOG_RETENTION_DAYS`

Log retention periods (in days).

```ts
{
  cloudflare_dashboard: 30,
  r2_archive: 365,
}
```

### `LOGPUSH_CONFIG`

Logpush configuration.

```ts
{
  pathPrefix: 'logs/workers',
  pathDateFormat: 'YYYY/MM/DD',
  minLogLevel: 'info',
  includeAllErrors: true,
  maxBatchSizeBytes: 5000000,
  maxBatchIntervalSeconds: 30,
}
```

### `STRUCTURED_LOG_FIELDS`

Fields to include in structured logs.

```ts
[
  'timestamp',
  'level',
  'message',
  'requestId',
  'userId',
  'path',
  'method',
  'statusCode',
  'duration',
  'errorName',
  'errorMessage',
  'errorStack',
]
```

### `SENSITIVE_LOG_FIELDS`

Sensitive fields that should never be logged.

```ts
[
  'password',
  'token',
  'secret',
  'apiKey',
  'privateKey',
  'authorization',
  'cookie',
  'sessionId',
]
```

---

## MCP

**Source:** [`config/src/mcp.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/mcp.ts)

### `MCP_PATH`

Endpoint path, relative to the /v1 API base.

```ts
'/mcp'
```

### `MCP_SERVER_NAME`

Server name reported to MCP clients.

```ts
'pixelflare'
```

### `MCP_SERVER_INFO`

How MCP clients show the server, using the logo hosted on pixelflare.cc.

```ts
{
  title: SITE.title,
  description: 'Upload, organise and embed your Pixelflare images',
  websiteUrl: LINKS.homepage,
  icons: [
    {
      src: `${LINKS.homepage}/logo.png`,
      mimeType: 'image/png',
      sizes: ['152x152'],
    },
  ],
}
```

### `MCP_MAX_BODY_BYTES`

Largest JSON-RPC request body we'll read, tool calls are tiny.

```ts
64 * 1024
```

### `MCP_INSTRUCTIONS`

Usage hints sent to the client when it connects.

```ts
[
  "Manage the user's Pixelflare image library: images, albums and tags.",
  'To upload, call create_image with a filename and content_type, then run the returned curl command to send the file.',
  'delete_image is a soft delete that restore_image can undo.',
].join(' ')
```

---

## MIME Types

**Source:** [`config/src/mime-types.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/mime-types.ts)

### `MIME_IMAGE_JPEG`

JPEG image format.

```ts
'image/jpeg'
```

### `MIME_IMAGE_PNG`

PNG image format.

```ts
'image/png'
```

### `MIME_IMAGE_WEBP`

WebP image format.

```ts
'image/webp'
```

### `MIME_IMAGE_AVIF`

AVIF image format.

```ts
'image/avif'
```

### `MIME_IMAGE_GIF`

GIF image format (animated or static).

```ts
'image/gif'
```

### `MIME_IMAGE_SVG`

SVG vector image format.

```ts
'image/svg+xml'
```

### `MIME_IMAGE_HEIC`

HEIC image format (Apple).

```ts
'image/heic'
```

### `MIME_IMAGE_HEIF`

HEIF image format.

```ts
'image/heif'
```

### `MIME_APPLICATION_JSON`

JSON content type.

```ts
'application/json'
```

### `MIME_APPLICATION_OCTET_STREAM`

Generic binary data fallback.

```ts
'application/octet-stream'
```

### `MIME_MULTIPART_FORM_DATA`

Form data (multipart uploads).

```ts
'multipart/form-data'
```

### `MIME_APPLICATION_FORM_URLENCODED`

URL-encoded form data.

```ts
'application/x-www-form-urlencoded'
```

### `DEFAULT_IMAGE_MIME_TYPE`

Default image MIME type when content type is unknown.

```ts
MIME_IMAGE_JPEG
```

### `DEFAULT_MIME_TYPE`

Default fallback MIME type for any unknown file.

```ts
MIME_APPLICATION_OCTET_STREAM
```

---

## Pagination

**Source:** [`config/src/pagination.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/pagination.ts)

### `PAGINATION_OPTIONS`

```ts
[5, 10, 25, 50, 100]
```

### `PAGINATION`

```ts
{
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 200,
  MIN_LIMIT: 5,
  OPTIONS: PAGINATION_OPTIONS,
}
```

### `DB_QUERY_BATCH_SIZE`

D1 Database query batching configuration.

```ts
90
```

### `MAX_BATCH_IDS`

Maximum number of IDs allowed in a single batch fetch request.

```ts
50
```

---

## Scheduled

**Source:** [`config/src/scheduled.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/scheduled.ts)

### `CLEANUP_CRON_DEFAULT`

Default cron schedule for cleanup job (daily at 1 AM UTC).

```ts
'0 1 * * *'
```

### `ANALYTICS_CRON_DEFAULT`

Default cron schedule for the analytics import and rollups (every 15 minutes).

```ts
'*/15 * * * *'
```

### `BACKUP_SYNC_CRON_DEFAULT`

Default cron schedule for S3 backup sync (daily at 3 AM UTC).

```ts
'0 3 * * *'
```

### `CLEANUP_ENABLED_DEFAULT`

Default: enable cleanup job.

```ts
true
```

### `ANALYTICS_AGGREGATION_ENABLED_DEFAULT`

Default: enable analytics aggregation job.

```ts
true
```

### `BACKUP_SYNC_ENABLED_DEFAULT`

Default: enable backup sync job.

```ts
true
```

### `SOFT_DELETE_RETENTION_DAYS_DEFAULT`

Default soft delete retention period in days.

```ts
30
```

### `SOFT_DELETE_RETENTION_MS_DEFAULT`

Convert days to milliseconds.

```ts
SOFT_DELETE_RETENTION_DAYS_DEFAULT * 24 * 60 * 60 * 1000
```

---

## Security

**Source:** [`config/src/security.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/security.ts)

### `PATH_TRAVERSAL_PATTERN`

Pattern to detect path traversal attempts.

```ts
/\.\.|\/\.\.|\.\/|\\|%2e%2e|%252e%252e|%2f|%5c/gi
```

### `MAX_PATH_DEPTH`

Maximum allowed path depth.

```ts
5
```

### `BLOCKED_FILENAME_PATTERNS`

Blocked filename patterns for security.

```ts
[
  /^\./,
  /\.(exe|bat|cmd|sh|ps1|scr|com|pif)$/i,
  /\.\./g,
  /__proto__|constructor|prototype/i,
]
```

### `CONTENT_TYPE_DETECTION_SAMPLE_SIZE`

Number of bytes to read for content type detection.

```ts
100
```

### `MAX_IMAGE_DIMENSION`

Maximum allowed dimensions for image uploads (width or height in pixels).

```ts
50000
```

### `MIN_IMAGE_DIMENSION`

Minimum allowed dimensions for image uploads.

```ts
1
```

### `IMAGE_MAGIC_BYTES`

Magic bytes for image type validation.

```ts
{
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'image/gif': [0x47, 0x49, 0x46],
  'image/webp': [0x52, 0x49, 0x46, 0x46],
  'image/avif': [0x00, 0x00, 0x00],
}
```

---

## Status Checks

**Source:** [`config/src/status-checks.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/status-checks.ts)

### `DEPENDENCY_SERVICES`

All possible dependency services that can be monitored.

::: details Show value

```ts
[
  {
    key: 'database',
    label: 'Database (D1)',
    icon: 'Database',
    core: true,
    description: 'DB for metadata and user data',
  },
  {
    key: 'storage',
    label: 'Storage (R2)',
    icon: 'HardDrive',
    core: true,
    description: 'Object store for user images and files',
  },
  {
    key: 'cache',
    label: 'Cache (KV)',
    icon: 'Zap',
    core: true,
    description: 'Quick access store for caching',
  },
  {
    key: 'analytics',
    label: 'Analytics Engine',
    icon: 'Network',
    core: false,
    description: 'Analytics store and aggregation',
  },
  {
    key: 'ai',
    label: 'Workers AI',
    icon: 'Brain',
    core: false,
    description: 'Image classification and analysis',
  },
  {
    key: 'vectorize',
    label: 'Vectorize',
    icon: 'Sparkles',
    core: false,
    description: 'Vector database for semantic image search',
  },
  {
    key: 'queues',
    label: 'Queues',
    icon: 'Layers',
    core: false,
    description: 'Background job processing',
  },
  {
    key: 'turnstile',
    label: 'Turnstile',
    icon: 'ShieldCheck',
    core: false,
    description: 'CAPTCHA protection',
  },
  {
    key: 'pages',
    label: 'Pages',
    icon: 'FileCode',
    core: false,
    description: 'Frontend app hosting',
  },
]
```

:::

### `DEPENDENCY_SERVICE_MAP`

Map for O(1) lookup by key.

```ts
Object.fromEntries(DEPENDENCY_SERVICES.map((s) => [s.key, s]))
```

### `CORE_SERVICES`

Core services that are always required.

```ts
DEPENDENCY_SERVICES.filter((s) => s.core).map((s) => s.key)
```

### `OPTIONAL_SERVICES`

Optional services that may not be configured.

```ts
DEPENDENCY_SERVICES.filter((s) => !s.core).map((s) => s.key)
```

### `QUEUE_BINDINGS`

Queue binding definitions.

```ts
[
  { key: 'VARIANT_QUEUE', label: 'Variant Queue' },
  { key: 'BACKUP_QUEUE', label: 'Backup Queue' },
]
```

---

## Storage

**Source:** [`config/src/storage.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/storage.ts)

### `PRESIGNED_URL_EXPIRATION_SECONDS`

Default expiration time for presigned upload URLs in seconds (1 hour).

```ts
3600
```

---

## UI

**Source:** [`config/src/ui.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/ui.ts)

### `UI_NAVIGATION_DELAY_MS`

Timing Constants (milliseconds).

```ts
50
```

### `MAX_RECENT_SEARCHES`

Search and Memory Limits.

```ts
10
```

### `MAX_ITEMS_IN_MEMORY`

```ts
500
```

### `SEARCH_DEFAULT_LIMIT`

```ts
100
```

### `MAX_SAVED_VARIANTS`

Saved Custom Variants.

```ts
20
```

### `MAX_VARIANT_NAME_LENGTH`

```ts
50
```

---

## Upload Constraints

**Source:** [`config/src/upload-constraints.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/upload-constraints.ts)

### `EXPIRATION_OPTIONS`

::: details Show value

```ts
[
  {
    key: 'forever',
    name: 'Forever',
    description: 'Never expires',
    duration: null,
  },
  {
    key: '1hour',
    name: '1 Hour',
    description: 'Expires in 1 hour',
    duration: 1 * 60 * 60 * 1000,
  },
  {
    key: '1day',
    name: '1 Day',
    description: 'Expires in 1 day',
    duration: 24 * 60 * 60 * 1000,
  },
  {
    key: '1week',
    name: '1 Week',
    description: 'Expires in 1 week',
    duration: 7 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1month',
    name: '1 Month',
    description: 'Expires in 30 days',
    duration: 30 * 24 * 60 * 60 * 1000,
  },
  {
    key: '1year',
    name: '1 Year',
    description: 'Expires in 365 days',
    duration: 365 * 24 * 60 * 60 * 1000,
  },
]
```

:::

### `DEFAULT_LICENSE`

```ts
'none'
```

### `DEFAULT_VISIBILITY`

```ts
'unlisted'
```

### `LOCKED_VISIBILITY`

```ts
'public'
```

### `NSFW_ALLOWED`

NSFW configuration.

```ts
false
```

### `DEFAULT_NSFW`

```ts
false
```

### `MAX_FILE_SIZE`

```ts
100 * 1024 * 1024
```

### `MAX_FILENAME_LEN`

```ts
128
```

### `MAX_TAGS_PER_IMAGE`

```ts
20
```

### `MAX_TAG_LENGTH`

```ts
50
```

### `MAX_ALBUM_SLUG_LENGTH`

```ts
50
```

### `MAX_ALBUM_TITLE_LENGTH`

```ts
100
```

### `MAX_ALBUM_DESCRIPTION_LENGTH`

```ts
500
```

### `MAX_ALT_TEXT_LENGTH`

```ts
500
```

### `MAX_OWNER_SLUG_LENGTH`

```ts
50
```

### `MAX_IMAGE_TITLE_LENGTH`

```ts
255
```

### `MAX_TAG_DESCRIPTION_LENGTH`

```ts
200
```

### `MAX_COLOR_LENGTH`

```ts
20
```

### `MAX_IMAGE_TITLE_TRUNCATION`

```ts
128
```

### `SLUG_PATTERN`

Allowed characters for slugs.

```ts
/^[a-z0-9-_]+$/
```

### `OWNER_SLUG_PATTERN`

Allowed characters for owner slugs.

```ts
/^[a-z0-9-_]+$/
```

### `FILENAME_PATTERN`

Allowed characters for filenames.

```ts
/^[a-zA-Z0-9-_. ]+$/
```

### `SHORT_ID_LENGTH`

Short ID length (for image short URLs).

```ts
6
```

### `MAX_FILES`

Maximum number of files that can be uploaded at once.

```ts
100
```

### `MAX_BULK_IMPORT`

Maximum number of files to import from URLs in one operation.

```ts
20
```

### `ALLOWED_FILE_TYPES`

Allowed file types for image uploads.

```ts
['image/*']
```

### `ACCEPTED_IMAGE_TYPES`

Accepted image MIME types.

```ts
[
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/heic',
  'image/heif',
]
```

### `DEFAULT_ALBUM`

Default album for images without an album.

```ts
'images'
```

### `THUMBNAIL_CONFIG`

Thumbnail dimensions for preview generation.

```ts
{
  width: 256,
  height: 192,
}
```

### `DEFAULT_STRIP_METADATA`

Whether to strip EXIF metadata from images by default.

```ts
true
```

### `DEFAULT_EMBED_LICENSE`

Whether to embed license in image metadata by default.

```ts
false
```

### `MAX_CUSTOM_LICENSES`

Maximum number of custom licenses per user.

```ts
20
```

### `MAX_LICENSE_NAME_LENGTH`

Maximum length for custom license name.

```ts
100
```

### `MAX_COPYRIGHT_NOTICE_LENGTH`

Maximum length for copyright notice.

```ts
500
```

### `MAX_SPDX_IDENTIFIER_LENGTH`

Maximum length for SPDX identifier.

```ts
100
```

### `MAX_AUTHOR_LENGTH`

Maximum length for author name.

```ts
200
```

### `DEFAULT_PRESERVE_EXTENSION`

Whether to preserve file extensions in filenames by default.

```ts
true
```

### `DEFAULT_ENCRYPT`

Whether to encrypt images at rest by default.

```ts
false
```

### `DEFAULT_PERMISSION`

Default permission for images (inherit from album by default).

```ts
'inherit'
```

### `DEFAULT_EXPIRATION`

Default expiration.

```ts
'forever'
```

### `LOCKED_EXPIRATION`

Currently disabled/locked expiration option.

```ts
'forever'
```

### `LOCKED_EXPIRATION_MESSAGE`

Message for locked expiration.

```ts
'Expiration time is currently set to Forever for all uploads on this instance.'
```

---

## Usage Limits

**Source:** [`config/src/usage-limits.ts`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/usage-limits.ts)

### `USAGE_LIMITS`

::: details Show value

```ts
{
  GRACE_PERCENTAGE: 1,
  CACHE_TTL_SECONDS: 300,
  CACHE_KEY_PREFIX: 'usage:count:',
  PLANS: {
    free: {
      MAX_IMAGES: 100,
      label: 'Free',
    },
    sponsor: {
      MAX_IMAGES: 1000,
      label: 'GitHub Sponsor',
    },
    starter: {
      MAX_IMAGES: 1000,
      label: 'Starter',
    },
    pro: {
      MAX_IMAGES: 25000,
      label: 'Pro',
    },
  },
  GITHUB_SPONSORS: {
    API_URL: 'https://github-sponsors-api.as93.net/lissy93',
    CACHE_KEY_PREFIX: 'sponsor:check:',
    CACHE_TTL_SECONDS: 3600,
  },
}
```

:::

---

**Total Categories:** 29
**Total Constants:** 295

<!-- prettier-ignore-end -->
