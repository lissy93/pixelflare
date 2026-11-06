/**
 * Pixelflare's Drizzle schema definitions for the D1 database
 */

import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  real,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';

// ============================================================================
// USERS
// ============================================================================

export const users = sqliteTable(
  'users',
  {
    owner: text('owner').primaryKey().notNull(),
    cf_sub: text('cf_sub').unique(), // Cloudflare Access subject (UUID) - unique identifier
    authjs_user_id: text('authjs_user_id'), // Auth.js user ID - for authjs mode
    display_name: text('display_name'),
    email: text('email'),
    plan_tier: text('plan_tier').notNull().default('free'), // Usage plan: free, starter, pro
    stripe_customer_id: text('stripe_customer_id'), // Stripe customer ID
    stripe_subscription_id: text('stripe_subscription_id'), // Stripe subscription ID
    subscription_status: text('subscription_status'), // Stripe subscription status (active, canceled, past_due, etc)
    subscription_current_period_end: text('subscription_current_period_end'), // ISO 8601 date when current period ends
    billing_cycle: text('billing_cycle'), // Billing cycle: monthly or annual
    cancel_at_period_end: integer('cancel_at_period_end', { mode: 'boolean' }), // Whether subscription will cancel at period end
    tmk_version: integer('tmk_version').notNull().default(1), // Tenant Master Key version for encryption
    tmk_kv_key: text('tmk_kv_key'), // KV key where wrapped TMK is stored (e.g., "tmk:alice:v1")
    name: text('name'), // Public profile name
    profile_picture: text('profile_picture'), // Public profile picture URL
    bio: text('bio'), // Public profile bio (256 chars max)
    website: text('website'), // Public profile website URL
    github: text('github'), // Public profile GitHub username/URL
    profile_visibility: text('profile_visibility').default('public'), // 'public' or 'private'
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => ({
    planTierIdx: index('idx_users_plan_tier').on(table.plan_tier),
    stripeCustomerIdx: index('idx_users_stripe_customer').on(table.stripe_customer_id),
    stripeSubscriptionIdx: index('idx_users_stripe_subscription').on(table.stripe_subscription_id),
  })
);

// ============================================================================
// AUTH.JS TABLES (for authjs mode)
// ============================================================================

export const authjsUsers = sqliteTable('authjs_users', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: integer('emailVerified', { mode: 'timestamp_ms' }),
  image: text('image'),
});

export const authjsAccounts = sqliteTable(
  'authjs_accounts',
  {
    userId: text('userId')
      .notNull()
      .references(() => authjsUsers.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('providerAccountId').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state'),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.provider, table.providerAccountId] }),
  })
);

export const authjsSessions = sqliteTable('authjs_sessions', {
  sessionToken: text('sessionToken').primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => authjsUsers.id, { onDelete: 'cascade' }),
  expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
});

export const authjsVerificationTokens = sqliteTable(
  'authjs_verification_tokens',
  {
    identifier: text('identifier').notNull(),
    token: text('token').notNull(),
    expires: integer('expires', { mode: 'timestamp_ms' }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.identifier, table.token] }),
  })
);

// ============================================================================
// ALBUMS
// ============================================================================

export const albums = sqliteTable(
  'albums',
  {
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    album_slug: text('album_slug').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    permission: text('permission').notNull().default('private'), // 'public' or 'private'
    color: text('color'), // Palette colour name, shared with tags
    is_favourited: integer('is_favourited', { mode: 'boolean' }).notNull().default(false),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.owner, table.album_slug] }),
    permissionIdx: index('idx_albums_permission').on(table.owner, table.permission),
  })
);

// ============================================================================
// IMAGES
// ============================================================================

export const images = sqliteTable(
  'images',
  {
    id: text('id').primaryKey().notNull(),
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    filename: text('filename').notNull(),
    album_slug: text('album_slug').notNull(),
    content_type: text('content_type'),
    size_bytes: integer('size_bytes'),
    width: integer('width'),
    height: integer('height'),
    alt: text('alt'),
    is_private: integer('is_private').notNull().default(0),
    strip_metadata: integer('strip_metadata').notNull().default(0),
    nsfw: integer('nsfw').notNull().default(0),
    license: text('license').notNull().default('none'),
    visibility: text('visibility').notNull().default('unlisted'),
    permission: text('permission').notNull().default('inherit'), // 'public', 'private', or 'inherit'
    expiration_date: text('expiration_date'),
    uploaded: integer('uploaded').notNull().default(0),
    variants_ready: text('variants_ready').notNull().default('[]'),
    deleted_at: text('deleted_at'),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
    last_accessed_at: text('last_accessed_at'),
    backup_status: text('backup_status').default('pending'),
    backup_synced_at: text('backup_synced_at'),
    backup_s3_key: text('backup_s3_key'),
    backup_error: text('backup_error'),
    is_encrypted: integer('is_encrypted').notNull().default(0), // Whether image is encrypted at rest
    key_version: integer('key_version'), // TMK version used to wrap the CEK
    embed_license: integer('embed_license').notNull().default(0), // Whether to embed license in file metadata
    upload_token_id: text('upload_token_id'), // Id of the newest upload URL
  },
  (table) => ({
    ownerFilenameUnique: uniqueIndex('images_owner_filename_unique').on(
      table.owner,
      table.filename
    ),
    permissionIdx: index('idx_images_permission').on(table.owner, table.permission),
    ownerListingIdx: index('idx_images_owner_deleted_created').on(
      table.owner,
      table.deleted_at,
      table.created_at
    ),
  })
);

// ============================================================================
// TAGS
// ============================================================================

export const tags = sqliteTable(
  'tags',
  {
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    tag_slug: text('tag_slug').notNull(),
    description: text('description'),
    color: text('color'),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.owner, table.tag_slug] }),
    ownerIdx: index('tags_owner_idx').on(table.owner),
  })
);

// ============================================================================
// IMAGE_TAGS
// ============================================================================

export const imageTags = sqliteTable(
  'image_tags',
  {
    image_id: text('image_id')
      .notNull()
      .references(() => images.id),
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    tag_slug: text('tag_slug').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.image_id, table.tag_slug] }),
    ownerTagIdx: index('image_tags_owner_tag_slug_idx').on(table.owner, table.tag_slug),
  })
);

// ============================================================================
// FAVOURITES
// ============================================================================

export const favourites = sqliteTable(
  'favourites',
  {
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    image_id: text('image_id')
      .notNull()
      .references(() => images.id),
    created_at: text('created_at').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.owner, table.image_id] }),
    ownerIdx: index('favourites_owner_idx').on(table.owner),
    imageIdIdx: index('favourites_image_id_idx').on(table.image_id),
    createdAtIdx: index('favourites_created_at_idx').on(table.created_at),
  })
);

// ============================================================================
// IMAGE_AI (AI Classification Results)
// ============================================================================

export const imageAi = sqliteTable(
  'image_ai',
  {
    owner: text('owner')
      .notNull()
      .references(() => users.owner),
    image_id: text('image_id')
      .notNull()
      .references(() => images.id, { onDelete: 'cascade' }),
    analyzed_at: text('analyzed_at').notNull(),
    labels_json: text('labels_json'),
    label_scores_json: text('label_scores_json'),
    caption: text('caption'),
    colors_json: text('colors_json'),
    nsfw_score: real('nsfw_score'),
    nsfw_flagged: integer('nsfw_flagged').notNull().default(0),
    model_version: text('model_version'),
    processing_time_ms: integer('processing_time_ms'),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.owner, table.image_id] }),
    ownerIdx: index('image_ai_owner_idx').on(table.owner),
    nsfwIdx: index('image_ai_nsfw_idx').on(table.nsfw_flagged),
    analyzedAtIdx: index('image_ai_analyzed_at_idx').on(table.analyzed_at),
  })
);

// ============================================================================
// API_KEYS
// ============================================================================

export const apiKeys = sqliteTable('api_keys', {
  key_id: text('key_id').primaryKey().notNull(),
  owner: text('owner')
    .notNull()
    .references(() => users.owner),
  key_hash: text('key_hash').notNull(),
  name: text('name'),
  scopes: text('scopes').notNull(),
  created_at: text('created_at').notNull(),
  expires_at: text('expires_at'),
  revoked_at: text('revoked_at'),
  last_used_at: text('last_used_at'),
  allowed_ips: text('allowed_ips'),
});

// ============================================================================
// USER_BACKUP_CONFIGS
// ============================================================================

export const userBackupConfigs = sqliteTable('user_backup_configs', {
  owner: text('owner')
    .primaryKey()
    .notNull()
    .references(() => users.owner),
  enabled: integer('enabled').notNull().default(0),
  s3_endpoint: text('s3_endpoint').notNull(),
  s3_region: text('s3_region').notNull(),
  s3_bucket: text('s3_bucket').notNull(),
  s3_path_prefix: text('s3_path_prefix').notNull().default(''),
  s3_access_key_id_hash: text('s3_access_key_id_hash').notNull(),
  last_tested_at: text('last_tested_at'),
  test_status: text('test_status'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
  last_sync_at: text('last_sync_at'),
});

// ============================================================================
// IMAGE_ALIASES (optional - for backward compat when renaming/moving)
// ============================================================================

export const imageAliases = sqliteTable(
  'image_aliases',
  {
    alias_owner: text('alias_owner').notNull(),
    alias_album_slug: text('alias_album_slug').notNull(),
    alias_filename: text('alias_filename').notNull(),
    image_id: text('image_id')
      .notNull()
      .references(() => images.id),
    created_at: text('created_at').notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.alias_owner, table.alias_album_slug, table.alias_filename] }),
  })
);

// ============================================================================
// AUDIT LOGS
// ============================================================================

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey().notNull(),
    owner: text('owner')
      .notNull()
      .references(() => users.owner, { onDelete: 'cascade' }),
    created_at: text('created_at').notNull(),
    action: text('action').notNull(), // 'create', 'update', 'delete', 'restore'
    resource_type: text('resource_type').notNull(), // 'image', 'album', 'tag', etc.
    resource_id: text('resource_id'), // Can be null for bulk ops or failed attempts
    status: text('status').notNull(), // 'success', 'failed'
    affected_count: integer('affected_count').notNull().default(1),
    metadata: text('metadata'), // JSON string
  },
  (table) => ({
    ownerCreatedIdx: index('idx_audit_logs_owner_created').on(table.owner, table.created_at),
    createdIdx: index('idx_audit_logs_created').on(table.created_at),
    resourceIdx: index('idx_audit_logs_resource').on(table.resource_type, table.resource_id),
    actionIdx: index('idx_audit_logs_action').on(table.owner, table.action),
    // Unique constraint to prevent duplicate audit logs within same second
    // This prevents duplicates from retries or multiple middleware executions
    uniqueEvent: uniqueIndex('idx_audit_logs_unique_event').on(
      table.owner,
      table.action,
      table.resource_type,
      table.resource_id,
      table.status,
      table.created_at
    ),
  })
);

// ============================================================================
// USER SETTINGS
// ============================================================================

export const userSettings = sqliteTable('user_settings', {
  owner: text('owner')
    .primaryKey()
    .notNull()
    .references(() => users.owner, { onDelete: 'cascade' }),
  theme: text('theme').notNull().default('auto'),
  language: text('language').notNull().default('en'),
  accessibility_settings: text('accessibility_settings').notNull().default('{}'),
  upload_defaults: text('upload_defaults').notNull().default('{}'),
  image_view_mode: text('image_view_mode').notNull().default('regular'),
  embed_url_format: text('embed_url_format').notNull().default('full'),
  embed_use_custom_domain: integer('embed_use_custom_domain').notNull().default(0),
  embed_enabled_formats: text('embed_enabled_formats')
    .notNull()
    .default('["url","markdown","html","bbcode"]'),
  saved_custom_variants: text('saved_custom_variants').notNull().default('[]'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
});

// ============================================================================
// CUSTOM DOMAINS
// ============================================================================

export const customDomains = sqliteTable('custom_domains', {
  id: text('id').primaryKey().notNull(),
  owner: text('owner')
    .notNull()
    .references(() => users.owner, { onDelete: 'cascade' }),
  hostname: text('hostname').notNull().unique(),
  status: text('status').notNull().default('pending'),
  cf_id: text('cf_id'),
  verification_method: text('verification_method'),
  cname_target: text('cname_target'),
  txt_name: text('txt_name'),
  txt_value: text('txt_value'),
  last_error: text('last_error'),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
});

// ============================================================================
// CRYPTO EVENTS
// ============================================================================

export const cryptoEvents = sqliteTable(
  'crypto_events',
  {
    id: text('id').primaryKey().notNull(),
    owner: text('owner')
      .notNull()
      .references(() => users.owner, { onDelete: 'cascade' }),
    image_id: text('image_id').references(() => images.id, { onDelete: 'cascade' }), // Nullable for owner-level ops
    type: text('type').notNull(), // 'tmk_create', 'tmk_rotate', 'img_encrypt', 'bundle_export'
    detail: text('detail'), // JSON blob with operation-specific metadata
    created_at: text('created_at').notNull(),
  },
  (table) => ({
    ownerCreatedIdx: index('idx_crypto_events_owner_created').on(table.owner, table.created_at),
    typeIdx: index('idx_crypto_events_type').on(table.owner, table.type),
    imageIdx: index('idx_crypto_events_image').on(table.image_id),
  })
);

// ============================================================================
// WEBHOOKS
// ============================================================================

export const webhooks = sqliteTable(
  'webhooks',
  {
    id: text('id').primaryKey().notNull(),
    owner: text('owner')
      .notNull()
      .references(() => users.owner, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    events: text('events').notNull(), // JSON array of event types
    description: text('description'),
    secret: text('secret').notNull(),
    enabled: integer('enabled').notNull().default(1),
    failure_count: integer('failure_count').notNull().default(0),
    last_triggered_at: text('last_triggered_at'),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => ({
    ownerIdx: index('idx_webhooks_owner').on(table.owner),
    enabledIdx: index('idx_webhooks_enabled').on(table.enabled),
    ownerEnabledIdx: index('idx_webhooks_owner_enabled').on(table.owner, table.enabled),
  })
);

export const webhookDeliveries = sqliteTable(
  'webhook_deliveries',
  {
    id: text('id').primaryKey().notNull(),
    webhook_id: text('webhook_id')
      .notNull()
      .references(() => webhooks.id, { onDelete: 'cascade' }),
    event_type: text('event_type').notNull(),
    payload: text('payload').notNull(), // JSON payload
    status: integer('status').notNull(), // HTTP status code
    response: text('response'), // Response body (truncated)
    duration_ms: integer('duration_ms'),
    attempt: integer('attempt').notNull().default(1),
    delivered_at: text('delivered_at').notNull(),
  },
  (table) => ({
    webhookIdx: index('idx_webhook_deliveries_webhook').on(table.webhook_id),
    deliveredIdx: index('idx_webhook_deliveries_delivered').on(table.delivered_at),
  })
);

// ============================================================================
// CUSTOM LICENSES
// ============================================================================

export const customLicenses = sqliteTable(
  'custom_licenses',
  {
    id: text('id').primaryKey().notNull(),
    owner: text('owner')
      .notNull()
      .references(() => users.owner, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    spdx_identifier: text('spdx_identifier'),
    copyright_notice: text('copyright_notice'),
    author: text('author'),
    attribution_required: integer('attribution_required').notNull().default(0),
    commercial_use: integer('commercial_use').notNull().default(0),
    derivatives_allowed: integer('derivatives_allowed').notNull().default(0),
    share_alike: integer('share_alike').notNull().default(0),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => ({
    ownerIdx: index('idx_custom_licenses_owner').on(table.owner),
    ownerNameUnique: uniqueIndex('idx_custom_licenses_owner_name').on(table.owner, table.name),
  })
);

// ============================================================================
// TYPE INFERENCE EXPORTS
// ============================================================================

/**
 * Inferred types from Drizzle schema
 * - Select types: for reading from database
 * - Insert types: for inserting into database
 */

// Users
export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

// Albums
export type Album = InferSelectModel<typeof albums>;
export type NewAlbum = InferInsertModel<typeof albums>;

// Images (base type with SQLite integers)
export type Image = InferSelectModel<typeof images>;
export type NewImage = InferInsertModel<typeof images>;

// Tags
export type Tag = InferSelectModel<typeof tags>;
export type NewTag = InferInsertModel<typeof tags>;

// ImageTags
export type ImageTag = InferSelectModel<typeof imageTags>;
export type NewImageTag = InferInsertModel<typeof imageTags>;

// Favourites
export type Favourite = InferSelectModel<typeof favourites>;
export type NewFavourite = InferInsertModel<typeof favourites>;

// Image AI
export type ImageAi = InferSelectModel<typeof imageAi>;
export type NewImageAi = InferInsertModel<typeof imageAi>;

// API Keys
export type ApiKey = InferSelectModel<typeof apiKeys>;
export type NewApiKey = InferInsertModel<typeof apiKeys>;

// Image Aliases
export type ImageAlias = InferSelectModel<typeof imageAliases>;
export type NewImageAlias = InferInsertModel<typeof imageAliases>;

// User Backup Configs
export type UserBackupConfig = InferSelectModel<typeof userBackupConfigs>;
export type NewUserBackupConfig = InferInsertModel<typeof userBackupConfigs>;

// Audit Logs
export type AuditLog = InferSelectModel<typeof auditLogs>;
export type NewAuditLog = InferInsertModel<typeof auditLogs>;

// User Settings
export type UserSetting = InferSelectModel<typeof userSettings>;
export type NewUserSetting = InferInsertModel<typeof userSettings>;

// Custom Domains
export type CustomDomain = InferSelectModel<typeof customDomains>;
export type NewCustomDomain = InferInsertModel<typeof customDomains>;

// Crypto Events
export type CryptoEvent = InferSelectModel<typeof cryptoEvents>;
export type NewCryptoEvent = InferInsertModel<typeof cryptoEvents>;

// Webhooks
export type Webhook = InferSelectModel<typeof webhooks>;
export type NewWebhook = InferInsertModel<typeof webhooks>;

// Webhook Deliveries
export type WebhookDelivery = InferSelectModel<typeof webhookDeliveries>;
export type NewWebhookDelivery = InferInsertModel<typeof webhookDeliveries>;

// Custom Licenses
export type CustomLicense = InferSelectModel<typeof customLicenses>;
export type NewCustomLicense = InferInsertModel<typeof customLicenses>;

// ============================================================================
// BOOLEAN CONVERSION HELPER TYPES
// ============================================================================

/**
 * Helper type to convert SQLite integer boolean fields to TypeScript booleans
 * SQLite stores booleans as 0 (false) or 1 (true)
 */
type ConvertIntToBool<T, K extends keyof T> = Omit<T, K> & {
  [P in K]: T[P] extends number | null ? boolean : never;
};

/**
 * Image type with boolean fields converted from SQLite integers
 * Use this for API responses and application logic
 */
export type ImageWithBooleans = ConvertIntToBool<
  Image,
  'is_private' | 'strip_metadata' | 'nsfw' | 'uploaded' | 'is_encrypted' | 'embed_license'
>;
