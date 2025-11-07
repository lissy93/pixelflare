/**
 * Upload Store - Manages file upload state and logic
 */

import type { UppyFile, Meta } from '@uppy/core';
import { createImage, uploadImageFile } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import toast from '$lib/components/ui/Toast';

export interface FileMetadata {
  id: string;
  name: string;
  filename: string;
  alt: string;
  tags: string[];
  preview?: string;
  uploading: boolean;
  progress: number;
  uploaded: boolean;
  error: string | null;
  imageId?: string;
}

class UploadStore {
  files = $state<FileMetadata[]>([]);
  uploading = $state(false);

  /**
   * Update files list from Uppy instance
   */
  updateFilesList(uppyFiles: UppyFile<Meta, Record<string, never>>[], sanitizeFilename: (name: string) => string) {
    this.files = uppyFiles.map(file => {
      const existing = this.files.find(f => f.id === file.id);
      return existing || {
        id: file.id,
        name: file.name,
        filename: sanitizeFilename(file.name),
        alt: '',
        tags: [],
        preview: file.preview,
        uploading: false,
        progress: 0,
        uploaded: false,
        error: null
      };
    });
  }

  /**
   * Update file preview
   */
  updateFilePreview(fileId: string, preview: string) {
    const fileIndex = this.files.findIndex(f => f.id === fileId);
    if (fileIndex !== -1) {
      this.files[fileIndex].preview = preview;
      this.files = [...this.files]; // Trigger reactivity
    }
  }

  /**
   * Update a specific file's metadata
   */
  updateFile(fileId: string, updates: Partial<FileMetadata>) {
    const fileIndex = this.files.findIndex(f => f.id === fileId);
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

    this.files = this.files.map(file => ({
      ...file,
      tags: [...new Set([...file.tags, ...bulkTags])]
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
          height: img.naturalHeight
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

        const imageResponse = await createImage({
          filename: fileMetadata.filename.trim(),
          album: album.trim(),
          tags: fileMetadata.tags,
          alt: fileMetadata.alt.trim() || undefined,
          width: metadata.width,
          height: metadata.height,
          size_bytes: fileData.size,
          content_type: fileData.type
        });

        fileMetadata.imageId = imageResponse.id;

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
        fileMetadata.error = err instanceof Error ? err.message : 'Upload failed';
        this.files = [...this.files];

        handleError(err, {
          operation: `Upload ${fileMetadata.filename}`,
          component: 'UploadStore'
        });
      }
    }

    this.uploading = false;

    const successCount = this.files.filter(f => f.uploaded).length;
    const failCount = this.files.filter(f => f.error).length;

    onComplete(successCount, failCount);
  }

  /**
   * Retry failed uploads
   */
  retryFailed() {
    this.files = this.files.map(f => {
      if (f.error) {
        return {
          ...f,
          uploaded: false,
          error: null,
          progress: 0
        };
      }
      return f;
    });
  }

  /**
   * Clear completed uploads
   */
  clearCompleted(removeFile: (id: string) => void) {
    const completedIds = this.files.filter(f => f.uploaded).map(f => f.id);

    completedIds.forEach(id => {
      removeFile(id);
    });

    this.files = this.files.filter(f => !f.uploaded);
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
