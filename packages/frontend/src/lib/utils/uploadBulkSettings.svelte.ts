/**
 * Composable for managing bulk upload settings
 * Automatically applies bulk settings to files that haven't been manually modified
 */

import { untrack } from 'svelte';
import type { UploadStore } from '$lib/stores/upload.svelte';
import {
  type LicenseKey,
  type ExpirationKey,
  DEFAULT_NSFW,
  DEFAULT_LICENSE,
  DEFAULT_VISIBILITY,
  DEFAULT_EXPIRATION,
  DEFAULT_STRIP_METADATA,
  DEFAULT_PRESERVE_EXTENSION,
  DEFAULT_ENCRYPT,
  DEFAULT_PERMISSION,
} from '@pixflare/config';
import { type VisibilityKey } from '$lib/constants/visibility';

export function useUploadBulkSettings(uploadStore: UploadStore) {
  // Bulk settings state - using object to preserve reactivity
  const state = $state({
    bulkTags: [] as string[],
    bulkNsfw: DEFAULT_NSFW,
    bulkLicense: DEFAULT_LICENSE as LicenseKey,
    bulkVisibility: DEFAULT_VISIBILITY as VisibilityKey,
    bulkExpiration: DEFAULT_EXPIRATION as ExpirationKey,
    bulkPermission: DEFAULT_PERMISSION as 'public' | 'private' | 'inherit',
    bulkStripMetadata: DEFAULT_STRIP_METADATA,
    bulkPreserveExtension: DEFAULT_PRESERVE_EXTENSION,
    bulkEncrypt: DEFAULT_ENCRYPT,
    previousBulkTags: [] as string[],
    previousBulkLicense: DEFAULT_LICENSE as LicenseKey,
  });

  // Automatically apply bulk settings to all files whenever they change
  $effect(() => {
    // Track changes to bulk settings only (not file changes)
    const bulkSettings = {
      nsfw: state.bulkNsfw,
      license: state.bulkLicense,
      visibility: state.bulkVisibility,
      expiration: state.bulkExpiration,
      permission: state.bulkPermission,
      stripMetadata: state.bulkStripMetadata,
      preserveExtension: state.bulkPreserveExtension,
      encrypt: state.bulkEncrypt,
    };

    // Use untrack to read files without subscribing to file changes
    untrack(() => {
      if (uploadStore.files.length > 0) {
        uploadStore.files = uploadStore.files.map(
          (file: import('$lib/stores/upload.svelte').FileMetadata) => {
            const updates: Partial<typeof file> = {};

            // Checkboxes always apply to all files that haven't been manually modified
            if (!file.nsfwManuallyModified) updates.nsfw = bulkSettings.nsfw;
            if (!file.stripMetadataManuallyModified)
              updates.stripMetadata = bulkSettings.stripMetadata;
            if (!file.preserveExtensionManuallyModified)
              updates.preserveExtension = bulkSettings.preserveExtension;
            if (!file.encryptManuallyModified) updates.encrypt = bulkSettings.encrypt;

            // License only updates files that match the previous bulk license
            if (file.license === state.previousBulkLicense) {
              updates.license = bulkSettings.license;
            }

            // Visibility, expiration, and permission only apply if not manually modified
            if (!file.visibilityManuallyModified) updates.visibility = bulkSettings.visibility;
            if (!file.expirationManuallyModified) updates.expiration = bulkSettings.expiration;
            if (!file.permissionManuallyModified) updates.permission = bulkSettings.permission;

            return { ...file, ...updates };
          }
        );
      }

      // Update previous license for next change
      state.previousBulkLicense = bulkSettings.license;
    });
  });

  // Automatically apply bulk tags to all files (while preserving custom tags)
  $effect(() => {
    // Track changes to bulk tags only
    const currentBulkTags = state.bulkTags;

    // Use untrack to read files without subscribing to file changes
    untrack(() => {
      if (uploadStore.files.length > 0) {
        // Find new tags that were added (not in previous bulk tags)
        const newTags = currentBulkTags.filter((tag) => !state.previousBulkTags.includes(tag));

        // Find tags that were removed (in previous but not in current)
        const removedTags = state.previousBulkTags.filter((tag) => !currentBulkTags.includes(tag));

        uploadStore.files = uploadStore.files.map(
          (file: import('$lib/stores/upload.svelte').FileMetadata) => {
            // Start with current file tags
            let updatedTags = [...file.tags];

            // Add new bulk tags (if not already present)
            newTags.forEach((tag) => {
              if (!updatedTags.includes(tag)) {
                updatedTags.push(tag);
              }
            });

            // Remove tags that were removed from bulk tags
            updatedTags = updatedTags.filter((tag) => !removedTags.includes(tag));

            // Ensure all current bulk tags are present
            currentBulkTags.forEach((tag) => {
              if (!updatedTags.includes(tag)) {
                updatedTags.push(tag);
              }
            });

            return {
              ...file,
              tags: updatedTags,
            };
          }
        );
      }

      // Update previous bulk tags
      state.previousBulkTags = [...currentBulkTags];
    });
  });

  return state;
}
