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
  type Icon,
} from 'lucide-svelte';
import { m } from '$lib/utils/language';
import type { ComponentType } from 'svelte';

export interface SettingsRoute {
  href: string;
  titleKey: () => string;
  descriptionKey: () => string;
  icon: ComponentType<Icon>;
}

export const SETTINGS_ROUTES: readonly SettingsRoute[] = [
  {
    href: '/app/settings/appearance',
    titleKey: m.settings_appearance_title,
    descriptionKey: m.settings_appearance_description,
    icon: Palette,
  },
  {
    href: '/app/settings/account',
    titleKey: m.settings_account_title,
    descriptionKey: m.settings_account_description,
    icon: User,
  },
  {
    href: '/app/settings/custom-domain',
    titleKey: m.settings_custom_domain_title,
    descriptionKey: m.settings_custom_domain_description,
    icon: Globe,
  },
  {
    href: '/app/settings/s3-backup',
    titleKey: m.settings_s3_backup_title,
    descriptionKey: m.settings_s3_backup_description,
    icon: Database,
  },
  {
    href: '/app/settings/api-keys',
    titleKey: m.settings_api_keys_title,
    descriptionKey: m.settings_api_keys_description,
    icon: Key,
  },
  {
    href: '/app/settings/upload-settings',
    titleKey: m.settings_upload_settings_title,
    descriptionKey: m.settings_upload_settings_description,
    icon: Upload,
  },
  {
    href: '/app/settings/usage',
    titleKey: m.settings_usage_title,
    descriptionKey: m.settings_usage_description,
    icon: BarChart3,
  },
  {
    href: '/app/settings/audit-log',
    titleKey: () => 'Audit Log',
    descriptionKey: () => 'Track all changes made to your images, albums, and settings',
    icon: FileClock,
  },
  {
    href: '/app/settings/status',
    titleKey: () => 'Status',
    descriptionKey: () => 'System health, dependencies, and infrastructure status',
    icon: Activity,
  },
  {
    href: '/app/settings/debug',
    titleKey: () => 'About',
    descriptionKey: () => 'Information about this PixelFlare instance',
    icon: Info,
  },
] as const;

/** Map of route paths to their metadata for O(1) lookup */
export const SETTINGS_ROUTE_MAP = Object.fromEntries(
  SETTINGS_ROUTES.map((route) => [route.href, route])
) as Record<string, SettingsRoute>;
