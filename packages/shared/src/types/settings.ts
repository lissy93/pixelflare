import type { ExpirationKey, LicenseKey, VisibilityKey } from '@pixflare/config';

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

export type ViewMode = 'regular' | 'expanded';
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
