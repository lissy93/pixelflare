/**
 * Settings Routes Configuration
 * Centralized source of truth for all settings pages metadata
 */

import {
  Palette,
  User,
  Globe,
  Database,
  Key,
  Upload,
  BarChart3,
  Info,
  FileClock,
  Activity,
  Code2,
  Shield,
  Webhook,
  type Icon,
} from 'lucide-svelte';
import { m } from '$lib/utils/language';
import type { ComponentType } from 'svelte';

export interface SettingsSubsection {
  id: string;
  titleKey: () => string;
  descriptionKey?: () => string;
  keywords: string[];
}

export interface SettingsRoute {
  href: string;
  titleKey: () => string;
  descriptionKey: () => string;
  icon: ComponentType<Icon>;
  subsections?: SettingsSubsection[];
}

export const SETTINGS_ROUTES: readonly SettingsRoute[] = [
  {
    href: '/app/settings/account',
    titleKey: m.settings_account_title,
    descriptionKey: m.settings_account_description,
    icon: User,
    subsections: [
      {
        id: 'account-auth',
        titleKey: m.settings_account_authMethod,
        descriptionKey: m.settings_account_authMethod_description,
        keywords: ['auth', 'authentication', 'login', 'oauth', 'security', 'password'],
      },
      {
        id: 'account-profile',
        titleKey: () => 'Public Profile',
        descriptionKey: () => 'Configure your public profile',
        keywords: ['profile', 'bio', 'name', 'avatar', 'picture', 'public', 'social'],
      },
      {
        id: 'account-danger',
        titleKey: m.settings_account_dangerZone,
        descriptionKey: m.settings_account_dangerZone_description,
        keywords: ['delete', 'remove', 'danger', 'account', 'close'],
      },
    ],
  },
  {
    href: '/app/settings/appearance',
    titleKey: m.settings_appearance_title,
    descriptionKey: m.settings_appearance_description,
    icon: Palette,
    subsections: [
      {
        id: 'appearance-theme',
        titleKey: m.settings_theme_title,
        descriptionKey: m.settings_theme_description,
        keywords: ['theme', 'dark', 'light', 'color', 'mode', 'style'],
      },
      {
        id: 'appearance-language',
        titleKey: m.settings_language_title,
        descriptionKey: m.settings_language_description,
        keywords: ['language', 'locale', 'translation', 'english', 'lang'],
      },
      {
        id: 'appearance-accessibility',
        titleKey: m.settings_accessibility_title,
        descriptionKey: m.settings_accessibility_description,
        keywords: ['accessibility', 'a11y', 'contrast', 'font', 'size', 'readable'],
      },
      {
        id: 'appearance-homepage-sections',
        titleKey: () => 'Homepage Sections',
        descriptionKey: () => 'Choose which sections are visible on your dashboard homepage',
        keywords: [
          'homepage',
          'dashboard',
          'sections',
          'customize',
          'visible',
          'hidden',
          'collapsed',
          'layout',
        ],
      },
    ],
  },
  {
    href: '/app/settings/embed-settings',
    titleKey: m.settings_embed_settings_title,
    descriptionKey: m.settings_embed_settings_description,
    icon: Code2,
    subsections: [
      {
        id: 'embed-image-view',
        titleKey: m.settings_image_view_title,
        descriptionKey: m.settings_image_view_description,
        keywords: ['image', 'view', 'display', 'preview', 'mode'],
      },
      {
        id: 'embed-url',
        titleKey: m.settings_embed_url_title,
        descriptionKey: m.settings_embed_url_description,
        keywords: ['embed', 'url', 'link', 'preferences', 'format'],
      },
      {
        id: 'embed-formats',
        titleKey: m.settings_embed_formats_title,
        descriptionKey: m.settings_embed_formats_description,
        keywords: ['embed', 'formats', 'markdown', 'html', 'bbcode'],
      },
      {
        id: 'embed-variants',
        titleKey: m.settings_saved_variants_title,
        descriptionKey: m.settings_saved_variants_description,
        keywords: ['variants', 'custom', 'saved', 'presets', 'sizes'],
      },
    ],
  },
  {
    href: '/app/settings/upload-settings',
    titleKey: m.settings_upload_settings_title,
    descriptionKey: m.settings_upload_settings_description,
    icon: Upload,
    subsections: [
      {
        id: 'upload-license',
        titleKey: m.settings_uploadDefaults_license,
        descriptionKey: m.settings_uploadDefaults_license_description,
        keywords: ['license', 'copyright', 'rights', 'usage'],
      },
      {
        id: 'upload-album',
        titleKey: m.settings_uploadDefaults_album,
        descriptionKey: m.settings_uploadDefaults_album_description,
        keywords: ['album', 'default', 'folder', 'category'],
      },
      {
        id: 'upload-metadata',
        titleKey: m.settings_uploadDefaults_stripMetadata,
        descriptionKey: m.settings_uploadDefaults_stripMetadata_description,
        keywords: ['metadata', 'exif', 'strip', 'remove', 'privacy'],
      },
      {
        id: 'upload-extension',
        titleKey: m.settings_uploadDefaults_preserveExtension,
        descriptionKey: m.settings_uploadDefaults_preserveExtension_description,
        keywords: ['extension', 'preserve', 'filename', 'file'],
      },
      {
        id: 'upload-visibility',
        titleKey: m.settings_uploadDefaults_visibility,
        descriptionKey: m.settings_uploadDefaults_visibility_description,
        keywords: ['visibility', 'public', 'private', 'unlisted', 'access'],
      },
      {
        id: 'upload-expiration',
        titleKey: m.settings_uploadDefaults_expiration,
        descriptionKey: m.settings_uploadDefaults_expiration_description,
        keywords: ['expiration', 'expire', 'ttl', 'lifetime', 'duration'],
      },
    ],
  },
  {
    href: '/app/settings/usage',
    titleKey: m.settings_usage_title,
    descriptionKey: m.settings_usage_description,
    icon: BarChart3,
    subsections: [
      {
        id: 'usage-quota',
        titleKey: m.settings_usage_upload_quota,
        descriptionKey: m.settings_usage_upload_quota_description,
        keywords: ['quota', 'limit', 'usage', 'allowance'],
      },
      {
        id: 'usage-subscription',
        titleKey: m.billing_current_subscription,
        descriptionKey: m.billing_current_subscription_description,
        keywords: ['subscription', 'billing', 'plan', 'payment'],
      },
      {
        id: 'usage-plans',
        titleKey: m.billing_available_plans,
        descriptionKey: m.billing_available_plans_description,
        keywords: ['plans', 'pricing', 'upgrade', 'tier'],
      },
      {
        id: 'usage-storage',
        titleKey: m.settings_usage_storageTitle,
        descriptionKey: m.settings_usage_storageDescription,
        keywords: ['storage', 'space', 'images', 'bytes', 'size'],
      },
      {
        id: 'usage-bandwidth',
        titleKey: m.settings_usage_bandwidthTitle,
        descriptionKey: m.settings_usage_bandwidthDescription,
        keywords: ['bandwidth', 'traffic', 'requests', 'data', 'transfer'],
      },
    ],
  },
  {
    href: '/app/settings/custom-domain',
    titleKey: m.settings_custom_domain_title,
    descriptionKey: m.settings_custom_domain_description,
    icon: Globe,
    subsections: [
      {
        id: 'domain-config',
        titleKey: m.settings_custom_domain_title,
        descriptionKey: m.settings_custom_domain_description,
        keywords: ['domain', 'custom', 'dns', 'cname', 'hostname', 'url'],
      },
      {
        id: 'domain-guide',
        titleKey: m.settings_custom_domain_guide_title,
        keywords: ['guide', 'setup', 'instructions', 'help', 'how'],
      },
    ],
  },
  {
    href: '/app/settings/s3-backup',
    titleKey: m.settings_s3_backup_title,
    descriptionKey: m.settings_s3_backup_description,
    icon: Database,
    subsections: [
      {
        id: 's3-config',
        titleKey: () => 'S3 Configuration',
        keywords: ['s3', 'backup', 'storage', 'aws', 'bucket', 'config', 'endpoint'],
      },
      {
        id: 's3-sync',
        titleKey: () => 'Sync Status',
        keywords: ['sync', 'status', 'backup', 'progress'],
      },
    ],
  },
  {
    href: '/app/settings/encryption',
    titleKey: m.settings_encryption_title,
    descriptionKey: m.settings_encryption_description,
    icon: Shield,
    subsections: [
      {
        id: 'encryption-status',
        titleKey: () => 'Encryption Status',
        keywords: ['encryption', 'status', 'enabled', 'disabled', 'security'],
      },
      {
        id: 'encryption-rotation',
        titleKey: () => 'Key Rotation',
        keywords: ['rotation', 'key', 'rotate', 'change', 'security'],
      },
      {
        id: 'encryption-export',
        titleKey: () => 'Export Key Bundle',
        keywords: ['export', 'key', 'bundle', 'download', 'backup'],
      },
      {
        id: 'encryption-guide',
        titleKey: () => 'How Encryption Works',
        keywords: ['guide', 'how', 'works', 'encryption', 'help'],
      },
    ],
  },
  {
    href: '/app/settings/api-keys',
    titleKey: m.settings_api_keys_title,
    descriptionKey: m.settings_api_keys_description,
    icon: Key,
    subsections: [
      {
        id: 'api-intro',
        titleKey: () => 'API Introduction',
        keywords: ['api', 'introduction', 'docs', 'documentation', 'guide'],
      },
      {
        id: 'api-keys',
        titleKey: () => 'Your API Keys',
        keywords: ['keys', 'api', 'token', 'authentication', 'credentials'],
      },
    ],
  },
  {
    href: '/app/settings/webhooks',
    titleKey: () => 'Webhooks',
    descriptionKey: () => 'Receive real-time notifications for events',
    icon: Webhook,
    subsections: [
      {
        id: 'webhooks-intro',
        titleKey: () => 'About Webhooks',
        keywords: ['webhooks', 'introduction', 'events', 'notifications', 'guide'],
      },
      {
        id: 'webhooks-list',
        titleKey: () => 'Your Webhooks',
        keywords: ['webhooks', 'list', 'configured', 'endpoints', 'urls'],
      },
    ],
  },
  {
    href: '/app/settings/audit-log',
    titleKey: m.settings_audit_log_title,
    descriptionKey: m.settings_audit_log_description,
    icon: FileClock,
    subsections: [
      {
        id: 'audit-overview',
        titleKey: () => 'Audit Log Overview',
        keywords: ['audit', 'log', 'history', 'activity', 'changes'],
      },
      {
        id: 'audit-filters',
        titleKey: () => 'Filters',
        keywords: ['filters', 'search', 'filter', 'action', 'resource'],
      },
      {
        id: 'audit-export',
        titleKey: () => 'Export',
        keywords: ['export', 'download', 'csv', 'backup'],
      },
    ],
  },
  {
    href: '/app/settings/status',
    titleKey: m.settings_status_title,
    descriptionKey: m.settings_status_description,
    icon: Activity,
    subsections: [
      {
        id: 'status-app',
        titleKey: () => 'App Status',
        keywords: ['status', 'health', 'uptime', 'running'],
      },
      {
        id: 'status-info',
        titleKey: () => 'App Information',
        keywords: ['info', 'version', 'build', 'details'],
      },
      {
        id: 'status-tasks',
        titleKey: () => 'Scheduled Tasks',
        keywords: ['tasks', 'cron', 'jobs', 'scheduled'],
      },
      {
        id: 'status-features',
        titleKey: () => 'Features',
        keywords: ['features', 'enabled', 'disabled', 'available'],
      },
      {
        id: 'status-cloudflare',
        titleKey: () => 'Cloudflare Status',
        keywords: ['cloudflare', 'infrastructure', 'status', 'platform'],
      },
    ],
  },
  {
    href: '/app/settings/info',
    titleKey: m.settings_info_title,
    descriptionKey: m.settings_info_description,
    icon: Info,
    subsections: [
      {
        id: 'info-about',
        titleKey: () => 'About',
        keywords: ['about', 'version', 'license', 'info', 'app'],
      },
      {
        id: 'info-support',
        titleKey: m.settings_info_support,
        descriptionKey: m.settings_info_support_description,
        keywords: ['support', 'help', 'contact', 'email', 'docs'],
      },
      {
        id: 'info-sponsor',
        titleKey: m.settings_info_sponsor,
        descriptionKey: m.settings_info_sponsor_description,
        keywords: ['sponsor', 'donate', 'support', 'contribute', 'github'],
      },
    ],
  },
] as const;

/** Map of route paths to their metadata for O(1) lookup */
export const SETTINGS_ROUTE_MAP = Object.fromEntries(
  SETTINGS_ROUTES.map((route) => [route.href, route])
) as Record<string, SettingsRoute>;
