/**
 * Upload Defaults Utility
 *
 * Handles default upload settings from URL parameters and user preferences
 */

import type { Page } from '@sveltejs/kit';
import { LICENSES, type LicenseKey } from '@pixflare/config';
import { VISIBILITY_OPTIONS, type VisibilityKey } from '$lib/constants/visibility';
import { EXPIRATION_OPTIONS, type ExpirationKey } from '$lib/constants/expiration';

// Valid keys for validation
const VALID_LICENSE_KEYS = new Set(LICENSES.map((l) => l.key));
const VALID_VISIBILITY_KEYS = new Set(VISIBILITY_OPTIONS.map((v) => v.key));
const VALID_EXPIRATION_KEYS = new Set(EXPIRATION_OPTIONS.map((e) => e.key));

export interface UploadDefaults {
  album?: string;
  tags?: string[];
  license?: LicenseKey;
  nsfw?: boolean;
  visibility?: VisibilityKey;
  expiration?: ExpirationKey;
  stripMetadata?: boolean;
  preserveExtension?: boolean;
}

/**
 * Parse upload defaults from URL search parameters
 */
export function parseUploadDefaults(page: Page): UploadDefaults {
  const params = page.url.searchParams;
  const defaults: UploadDefaults = {};

  // Album
  const album = params.get('album');
  if (album) defaults.album = album;

  // Tags (supports both 'tag' and 'tags', comma-separated)
  const tag = params.get('tag');
  const tags = params.get('tags');
  if (tag || tags) {
    const tagString = tag || tags || '';
    defaults.tags = tagString
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }

  // License (validate against allowed values)
  const license = params.get('license');
  if (license && VALID_LICENSE_KEYS.has(license as LicenseKey)) {
    defaults.license = license as LicenseKey;
  }

  // NSFW (boolean)
  const nsfw = params.get('nsfw');
  if (nsfw) defaults.nsfw = nsfw === 'true' || nsfw === '1';

  // Visibility (validate against allowed values)
  const visibility = params.get('visibility');
  if (visibility && VALID_VISIBILITY_KEYS.has(visibility as VisibilityKey)) {
    defaults.visibility = visibility as VisibilityKey;
  }

  // Expiration (validate against allowed values)
  const expiration = params.get('expiration');
  if (expiration && VALID_EXPIRATION_KEYS.has(expiration as ExpirationKey)) {
    defaults.expiration = expiration as ExpirationKey;
  }

  // Strip Metadata (boolean)
  const stripMetadata = params.get('stripMetadata') || params.get('strip_metadata');
  if (stripMetadata) defaults.stripMetadata = stripMetadata === 'true' || stripMetadata === '1';

  // Preserve Extension (boolean)
  const preserveExtension = params.get('preserveExtension') || params.get('preserve_extension');
  if (preserveExtension)
    defaults.preserveExtension = preserveExtension === 'true' || preserveExtension === '1';

  return defaults;
}

/**
 * Apply defaults to upload settings (can be extended to merge with user preferences)
 */
export function applyUploadDefaults(
  defaults: UploadDefaults,
  current: {
    selectedAlbum: string;
    bulkTags: string[];
    bulkLicense: LicenseKey;
    bulkNsfw: boolean;
    bulkVisibility: VisibilityKey;
    bulkExpiration: ExpirationKey;
    bulkStripMetadata: boolean;
    bulkPreserveExtension: boolean;
  }
) {
  return {
    selectedAlbum: defaults.album ?? current.selectedAlbum,
    bulkTags: defaults.tags ?? current.bulkTags,
    bulkLicense: defaults.license ?? current.bulkLicense,
    bulkNsfw: defaults.nsfw ?? current.bulkNsfw,
    bulkVisibility: defaults.visibility ?? current.bulkVisibility,
    bulkExpiration: defaults.expiration ?? current.bulkExpiration,
    bulkStripMetadata: defaults.stripMetadata ?? current.bulkStripMetadata,
    bulkPreserveExtension: defaults.preserveExtension ?? current.bulkPreserveExtension,
  };
}
