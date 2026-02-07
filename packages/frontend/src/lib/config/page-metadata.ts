/**
 * Centralized Page Metadata Configuration
 *
 * Defines metadata for all routes with i18n support
 * Used by PageMeta component to generate head tags
 */

export interface PageMetadata {
  /** i18n key for page title */
  titleKey: string;
  /** i18n key for page description */
  descriptionKey: string;
  /** Open Graph type */
  ogType?: 'website' | 'article' | 'profile';
  /** Prevent search engine indexing */
  noindex?: boolean;
  /** Static OG image path, or 'dynamic' for context-based images */
  ogImage?: string | 'dynamic';
}

/**
 * Metadata configuration for all routes
 * Route keys match the 'route' prop passed to <PageMeta>
 */
export const PAGE_METADATA: Record<string, PageMetadata> = {
  // ==================== PUBLIC PAGES ====================
  home: {
    titleKey: 'meta_title_home',
    descriptionKey: 'meta_desc_home',
    ogType: 'website',
    ogImage: '/og-default.png',
  },
  about: {
    titleKey: 'meta_title_about',
    descriptionKey: 'meta_desc_about',
    ogType: 'website',
    ogImage: '/og-default.png',
  },
  'about/features': {
    titleKey: 'meta_title_about_features',
    descriptionKey: 'meta_desc_about_features',
    ogType: 'website',
    ogImage: '/og-default.png',
  },
  'about/pricing': {
    titleKey: 'meta_title_about_pricing',
    descriptionKey: 'meta_desc_about_pricing',
    ogType: 'website',
    ogImage: '/og-default.png',
  },
  docs: {
    titleKey: 'meta_title_docs',
    descriptionKey: 'meta_desc_docs',
    ogType: 'website',
    ogImage: '/og-default.png',
  },
  'image-embed-lookup': {
    titleKey: 'meta_title_image_embed_lookup',
    descriptionKey: 'meta_desc_image_embed_lookup',
    ogType: 'website',
    ogImage: '/og-default.png',
  },

  // ==================== MAIN APP PAGES ====================
  dashboard: {
    titleKey: 'meta_title_dashboard',
    descriptionKey: 'meta_desc_dashboard',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  upload: {
    titleKey: 'meta_title_upload',
    descriptionKey: 'meta_desc_upload',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  images: {
    titleKey: 'meta_title_images',
    descriptionKey: 'meta_desc_images',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  albums: {
    titleKey: 'meta_title_albums',
    descriptionKey: 'meta_desc_albums',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  tags: {
    titleKey: 'meta_title_tags',
    descriptionKey: 'meta_desc_tags',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  search: {
    titleKey: 'meta_title_search',
    descriptionKey: 'meta_desc_search',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  favourites: {
    titleKey: 'meta_title_favourites',
    descriptionKey: 'meta_desc_favourites',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  stats: {
    titleKey: 'meta_title_stats',
    descriptionKey: 'meta_desc_stats',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'recycle-bin': {
    titleKey: 'meta_title_recycle_bin',
    descriptionKey: 'meta_desc_recycle_bin',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  data: {
    titleKey: 'meta_title_data',
    descriptionKey: 'meta_desc_data',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },

  // ==================== SETTINGS PAGES ====================
  settings: {
    titleKey: 'meta_title_settings',
    descriptionKey: 'meta_desc_settings',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-appearance': {
    titleKey: 'meta_title_settings_appearance',
    descriptionKey: 'meta_desc_settings_appearance',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-embed-settings': {
    titleKey: 'meta_title_settings_embed_settings',
    descriptionKey: 'meta_desc_settings_embed_settings',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-account': {
    titleKey: 'meta_title_settings_account',
    descriptionKey: 'meta_desc_settings_account',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-profile': {
    titleKey: 'meta_title_settings_profile',
    descriptionKey: 'meta_desc_settings_profile',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-custom-domain': {
    titleKey: 'meta_title_settings_custom_domain',
    descriptionKey: 'meta_desc_settings_custom_domain',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-s3-backup': {
    titleKey: 'meta_title_settings_s3_backup',
    descriptionKey: 'meta_desc_settings_s3_backup',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-encryption': {
    titleKey: 'meta_title_settings_encryption',
    descriptionKey: 'meta_desc_settings_encryption',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-api-keys': {
    titleKey: 'meta_title_settings_api_keys',
    descriptionKey: 'meta_desc_settings_api_keys',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-webhooks': {
    titleKey: 'meta_title_settings_webhooks',
    descriptionKey: 'meta_desc_settings_webhooks',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-upload': {
    titleKey: 'meta_title_settings_upload',
    descriptionKey: 'meta_desc_settings_upload',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-usage': {
    titleKey: 'meta_title_settings_usage',
    descriptionKey: 'meta_desc_settings_usage',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-audit-log': {
    titleKey: 'meta_title_settings_audit_log',
    descriptionKey: 'meta_desc_settings_audit_log',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-deletion-tools': {
    titleKey: 'meta_title_settings_deletion_tools',
    descriptionKey: 'meta_desc_settings_deletion_tools',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-status': {
    titleKey: 'meta_title_settings_status',
    descriptionKey: 'meta_desc_settings_status',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },
  'settings-info': {
    titleKey: 'meta_title_settings_info',
    descriptionKey: 'meta_desc_settings_info',
    ogType: 'website',
    noindex: true,
    ogImage: '/og-default.png',
  },

  // ==================== DYNAMIC PAGES ====================
  album: {
    titleKey: 'meta_title_album', // Template: "{albumName} - Albums"
    descriptionKey: 'meta_desc_album', // Template: "View {imageCount} images in {albumName}"
    ogType: 'article',
    noindex: true,
    ogImage: 'dynamic', // Use first image from album
  },
  tag: {
    titleKey: 'meta_title_tag', // Template: "#{tagName}"
    descriptionKey: 'meta_desc_tag', // Template: "Images tagged with {tagName}"
    ogType: 'article',
    noindex: true,
    ogImage: 'dynamic', // Use first image with tag
  },
  image: {
    titleKey: 'meta_title_image', // Template: "{imageName}"
    descriptionKey: 'meta_desc_image', // Template: "{imageName} from {albumName}"
    ogType: 'article',
    noindex: true,
    ogImage: 'dynamic', // Use actual image
  },

  // ==================== PUBLIC PROFILE PAGES ====================
  'public-profile': {
    titleKey: 'meta_title_public_profile', // Template: "{displayName} (@{username})"
    descriptionKey: 'meta_desc_public_profile', // Template: "{displayName}'s public profile with {albumCount} albums and {imageCount} images"
    ogType: 'profile',
    ogImage: 'dynamic', // Use profile picture
  },
  'public-album': {
    titleKey: 'meta_title_public_album', // Template: "{albumTitle} by {displayName}"
    descriptionKey: 'meta_desc_public_album', // Template: "View {imageCount} images in {albumTitle} by {displayName}"
    ogType: 'article',
    ogImage: 'dynamic', // Use first image from album
  },
  'public-image': {
    titleKey: 'meta_title_public_image', // Template: "{filename} - {albumTitle} by {displayName}"
    descriptionKey: 'meta_desc_public_image', // Template: "{filename} from {albumTitle} by {displayName}"
    ogType: 'article',
    ogImage: 'dynamic', // Use actual image
  },
};

/** Default values for missing metadata */
export const DEFAULT_METADATA: PageMetadata = {
  titleKey: 'meta_title_default',
  descriptionKey: 'meta_desc_default',
  ogType: 'website',
  ogImage: '/og-default.png',
};

/** Base title suffix (appended to all titles) */
export const BASE_TITLE_SUFFIX = 'Pixelflare CDN';

/** Default OG image (fallback) */
export const DEFAULT_OG_IMAGE = '/og-default.png';

/**
 * Public routes configuration for sitemap.xml
 * Maps route keys to their URL paths and SEO properties
 */
export interface SitemapRoute {
  path: string;
  priority: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
}

export const PUBLIC_ROUTES: Record<string, SitemapRoute> = {
  home: { path: '/', priority: '1.0', changefreq: 'monthly' },
  about: { path: '/about', priority: '0.8', changefreq: 'yearly' },
  'about-features': { path: '/about/features', priority: '0.7', changefreq: 'monthly' },
  'about-pricing': { path: '/about/pricing', priority: '0.7', changefreq: 'monthly' },
  docs: { path: '/docs', priority: '0.9', changefreq: 'monthly' },
  'image-embed-lookup': { path: '/i', priority: '0.6', changefreq: 'monthly' },
};
