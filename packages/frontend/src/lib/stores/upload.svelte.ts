/**
 * Upload Store - Manages file upload state and logic
 */

import type { UppyFile, Meta } from '@uppy/core';
import { createImage, uploadImageFile } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { extractUploadError } from '$lib/utils/uploadErrors';
import toast from '$lib/components/ui/Toast';
import { stripExtension } from '@pixflare/shared/urls';
import {
  type LicenseKey,
  type ExpirationKey,
  DEFAULT_NSFW,
  DEFAULT_LICENSE,
  DEFAULT_VISIBILITY,
  DEFAULT_EXPIRATION,
  DEFAULT_STRIP_METADATA,
  DEFAULT_PRESERVE_EXTENSION,
  DEFAULT_PERMISSION,
} from '@pixflare/config';
import { type VisibilityKey } from '$lib/constants/visibility';

export interface FileMetadata {
  id: string;
  name: string;
  filename: string;
  alt: string;
  tags: string[];
  tagsManuallyModified: boolean; // Track if user has manually changed tags
  nsfw: boolean;
  nsfwManuallyModified?: boolean;
  license: LicenseKey;
  licenseManuallyModified?: boolean;
  visibility: VisibilityKey;
  visibilityManuallyModified?: boolean;
  expiration: ExpirationKey;
  expirationManuallyModified?: boolean;
  permission: 'public' | 'private' | 'inherit';
  permissionManuallyModified?: boolean;
  stripMetadata: boolean;
  stripMetadataManuallyModified?: boolean;
  preserveExtension: boolean;
  preserveExtensionManuallyModified?: boolean;
  encrypt: boolean;
  encryptManuallyModified?: boolean;
  preview?: string;
  uploading: boolean;
  progress: number;
  uploaded: boolean;
  error: string | null;
  imageId?: string;
  imageUrl?: string;
  album?: string;
}

export class UploadStore {
  files = $state<FileMetadata[]>([]);
  uploading = $state(false);

  /**
   * Update files list from Uppy instance
   */
  updateFilesList(
    uppyFiles: UppyFile<Meta, Record<string, never>>[],
    sanitizeFilename: (name: string) => string,
    bulkSettings?: {
      tags: string[];
      nsfw: boolean;
      license: LicenseKey;
      visibility: VisibilityKey;
      expiration: ExpirationKey;
      permission: 'public' | 'private' | 'inherit';
      stripMetadata: boolean;
      preserveExtension: boolean;
    }
  ) {
    this.files = uppyFiles.map((file) => {
      const existing = this.files.find((f) => f.id === file.id);
      return (
        existing || {
          id: file.id,
          name: file.name,
          filename: sanitizeFilename(file.name),
          alt: '',
          tags: bulkSettings?.tags ?? [],
          tagsManuallyModified: false,
          nsfw: bulkSettings?.nsfw ?? DEFAULT_NSFW,
          license: bulkSettings?.license ?? DEFAULT_LICENSE,
          visibility: bulkSettings?.visibility ?? DEFAULT_VISIBILITY,
          expiration: bulkSettings?.expiration ?? DEFAULT_EXPIRATION,
          permission: bulkSettings?.permission ?? DEFAULT_PERMISSION,
          stripMetadata: bulkSettings?.stripMetadata ?? DEFAULT_STRIP_METADATA,
          preserveExtension: bulkSettings?.preserveExtension ?? DEFAULT_PRESERVE_EXTENSION,
          encrypt: false,
          preview: file.preview,
          uploading: false,
          progress: 0,
          uploaded: false,
          error: null,
        }
      );
    });
  }

  /**
   * Update file preview
   */
  updateFilePreview(fileId: string, preview: string) {
    const fileIndex = this.files.findIndex((f) => f.id === fileId);
    if (fileIndex !== -1) {
      this.files[fileIndex].preview = preview;
      this.files = [...this.files]; // Trigger reactivity
    }
  }

  /**
   * Update a specific file's metadata
   */
  updateFile(fileId: string, updates: Partial<FileMetadata>) {
    const fileIndex = this.files.findIndex((f) => f.id === fileId);
    if (fileIndex !== -1) {
      this.files[fileIndex] = { ...this.files[fileIndex], ...updates };
      this.files = [...this.files];
    }
  }

  /**
   * Apply bulk tags to all files
   */
  applyBulkTags(bulkTags: string[]) {
    if (bulkTags.length === 0) {
      toast.error('No tags to apply');
      return;
    }

    this.files = this.files.map((file) => ({
      ...file,
      tags: [...new Set([...file.tags, ...bulkTags])],
    }));

    toast.success(`Applied ${bulkTags.length} tag(s) to all files`);
  }

  /**
   * Extract image metadata from file
   */
  async extractImageMetadata(file: File): Promise<{ width?: number; height?: number }> {
    return new Promise((resolve) => {
      if (file.type === 'image/svg+xml') {
        resolve({});
        return;
      }

      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({});
      };

      img.src = url;
    });
  }

  /**
   * Upload all files
   */
  async uploadFiles(
    getFile: (id: string) => UppyFile<Meta, Record<string, never>> | undefined,
    album: string,
    onComplete: (successCount: number, failCount: number) => void
  ) {
    if (this.files.length === 0) return;
    if (!album.trim()) {
      toast.error('Please select an album');
      return;
    }

    this.uploading = true;

    for (const fileMetadata of this.files) {
      if (fileMetadata.uploaded) continue;

      const uppyFile = getFile(fileMetadata.id);
      if (!uppyFile) continue;

      fileMetadata.uploading = true;
      fileMetadata.progress = 0;
      fileMetadata.error = null;

      try {
        const fileData = uppyFile.data as File;
        const metadata = await this.extractImageMetadata(fileData);

        // Handle preserveExtension flag - strip extension if false
        const filename = fileMetadata.preserveExtension
          ? fileMetadata.filename.trim()
          : stripExtension(fileMetadata.filename.trim());

        const imageResponse = await createImage({
          filename,
          album: album.trim(),
          tags: fileMetadata.tags,
          alt: fileMetadata.alt.trim() || undefined,
          nsfw: fileMetadata.nsfw,
          license: fileMetadata.license,
          visibility: fileMetadata.visibility,
          expiration: fileMetadata.expiration,
          permission: fileMetadata.permission,
          strip_metadata: fileMetadata.stripMetadata,
          encrypt: fileMetadata.encrypt,
          width: metadata.width,
          height: metadata.height,
          size_bytes: fileData.size,
          content_type: fileData.type,
        });

        fileMetadata.imageId = imageResponse.id;
        fileMetadata.imageUrl = imageResponse.urls.default;
        fileMetadata.album = album;
        // Update filename with the actual filename from API (may have -2, -3 suffix if duplicate)
        fileMetadata.filename = imageResponse.filename;

        if (imageResponse.upload) {
          await uploadImageFile(imageResponse.upload.upload_url, fileData, (progress) => {
            fileMetadata.progress = Math.round(progress * 100);
            this.files = [...this.files];
          });
        }

        fileMetadata.uploaded = true;
        fileMetadata.uploading = false;
        fileMetadata.progress = 100;
        this.files = [...this.files];
      } catch (err) {
        fileMetadata.uploading = false;
        fileMetadata.error = extractUploadError(err);
        this.files = [...this.files];

        handleError(err, {
          operation: `Upload ${fileMetadata.filename}`,
          component: 'UploadStore',
        });
      }
    }

    this.uploading = false;

    const successCount = this.files.filter((f) => f.uploaded).length;
    const failCount = this.files.filter((f) => f.error).length;

    onComplete(successCount, failCount);
  }

  /**
   * Retry failed uploads
   */
  retryFailed() {
    this.files = this.files.map((f) => {
      if (f.error) {
        return {
          ...f,
          uploaded: false,
          error: null,
          progress: 0,
        };
      }
      return f;
    });
  }

  /**
   * Clear completed uploads
   */
  clearCompleted(removeFile: (id: string) => void) {
    const completedIds = this.files.filter((f) => f.uploaded).map((f) => f.id);

    completedIds.forEach((id) => {
      removeFile(id);
    });

    this.files = this.files.filter((f) => !f.uploaded);
  }

  /**
   * Reset store
   */
  reset() {
    this.files = [];
    this.uploading = false;
  }
}

export const uploadStore = new UploadStore();
