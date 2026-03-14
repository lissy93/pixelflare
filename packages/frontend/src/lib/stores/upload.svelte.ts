/**
 * Upload Store - Manages file upload state and logic
 */

import type { UppyFile, Meta } from '@uppy/core';
import { createImage, uploadImageFile, completeImageUpload } from '$lib/api/client';
import { handleError } from '$lib/utils/errors';
import { extractUploadError } from '$lib/utils/uploadErrors';
import { addPendingUpload, removePendingUpload } from '$lib/utils/pendingUploads';
import toast from '$lib/components/ui/Toast';
import { stripExtension } from '@pixflare/shared/urls';
import BackgroundUploadToast from '$lib/components/upload/BackgroundUploadToast.svelte';
import UploadCompleteToast from '$lib/components/upload/UploadCompleteToast.svelte';
import {
  type LicenseKey,
  type ExpirationKey,
  DEFAULT_NSFW,
  DEFAULT_LICENSE,
  DEFAULT_VISIBILITY,
  DEFAULT_EXPIRATION,
  DEFAULT_STRIP_METADATA,
  DEFAULT_PRESERVE_EXTENSION,
  MAX_IMAGE_DIMENSION,
  MIN_IMAGE_DIMENSION,
} from '@pixflare/config';
import { type VisibilityKey } from '$lib/constants/visibility';

/**
 * Number of concurrent uploads to process at once
 */
const UPLOAD_CONCURRENCY = 5;

/**
 * Maximum number of retry attempts for transient failures
 */
const MAX_RETRY_ATTEMPTS = 3;

/**
 * Check if an error is retryable (transient network/server error)
 */
function isRetryableError(err: unknown): boolean {
  if (!err) return false;

  // Handle Error objects
  if (err instanceof Error) {
    const message = err.message.toLowerCase();
    // Network errors
    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('connection')
    ) {
      return true;
    }
    // Timeout errors (but not aborts)
    if (message.includes('timeout') && !message.includes('abort')) {
      return true;
    }
  }

  // Handle API errors with status codes
  if (typeof err === 'object' && err !== null) {
    const apiError = err as { status?: number };
    if (apiError.status) {
      // Retry on 5xx server errors and 429 rate limits
      return apiError.status >= 500 || apiError.status === 429;
    }
  }

  return false;
}

/**
 * Execute operation with exponential backoff retry
 */
async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxAttempts: number = MAX_RETRY_ATTEMPTS,
  signal?: AbortSignal
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      // Check if aborted before attempt
      if (signal?.aborted) {
        throw new Error('Upload cancelled');
      }

      return await operation();
    } catch (err) {
      lastError = err;

      // Don't retry if aborted
      if (signal?.aborted) {
        throw err;
      }

      // Check if error is retryable
      const isLastAttempt = attempt === maxAttempts - 1;
      if (!isRetryableError(err) || isLastAttempt) {
        throw err;
      }

      // Exponential backoff: 1s, 2s, 4s
      const delayMs = Math.pow(2, attempt) * 1000;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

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
  stripMetadata: boolean;
  stripMetadataManuallyModified?: boolean;
  preserveExtension: boolean;
  preserveExtensionManuallyModified?: boolean;
  encrypt: boolean;
  encryptManuallyModified?: boolean;
  embedLicense: boolean;
  embedLicenseManuallyModified?: boolean;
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
  private progressThrottles = new Map<string, number>();
  private abortController: AbortController | null = null;
  private backgroundToastId: number | null = null;
  private lastToastUpdate = 0;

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
          stripMetadata: bulkSettings?.stripMetadata ?? DEFAULT_STRIP_METADATA,
          preserveExtension: bulkSettings?.preserveExtension ?? DEFAULT_PRESERVE_EXTENSION,
          encrypt: false,
          embedLicense: false,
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
   * Extract image metadata from file with timeout protection and dimension validation
   */
  async extractImageMetadata(file: File): Promise<{ width?: number; height?: number }> {
    return new Promise((resolve, reject) => {
      if (file.type === 'image/svg+xml') {
        resolve({});
        return;
      }

      const img = new Image();
      const url = URL.createObjectURL(file);
      let timeoutId: number | null = null;

      const cleanup = () => {
        URL.revokeObjectURL(url);
        if (timeoutId !== null) {
          clearTimeout(timeoutId);
        }
      };

      // Timeout after 10 seconds for corrupted/malformed images
      timeoutId = window.setTimeout(() => {
        cleanup();
        reject(new Error('Image metadata extraction timed out - file may be corrupted'));
      }, 10000);

      img.onload = () => {
        cleanup();

        const width = img.naturalWidth;
        const height = img.naturalHeight;

        // Validate dimensions
        if (width < MIN_IMAGE_DIMENSION || height < MIN_IMAGE_DIMENSION) {
          reject(
            new Error(
              `Image dimensions too small (${width}x${height}px). Minimum: ${MIN_IMAGE_DIMENSION}x${MIN_IMAGE_DIMENSION}px`
            )
          );
          return;
        }

        if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
          reject(
            new Error(
              `Image dimensions too large (${width}x${height}px). Maximum: ${MAX_IMAGE_DIMENSION}x${MAX_IMAGE_DIMENSION}px`
            )
          );
          return;
        }

        resolve({ width, height });
      };

      img.onerror = () => {
        cleanup();
        reject(new Error('Failed to load image - file may be corrupted or invalid'));
      };

      img.src = url;
    });
  }

  /**
   * Update file state immutably with optional throttling for progress updates
   */
  private updateFileState(fileId: string, updates: Partial<FileMetadata>, throttle = false): void {
    const fileIndex = this.files.findIndex((f) => f.id === fileId);
    if (fileIndex === -1) return;

    // Throttle progress updates to avoid excessive re-renders (max 10 updates/sec)
    // Never throttle 100% progress to avoid appearing stuck at 99%
    if (throttle && updates.progress !== undefined && updates.progress !== 100) {
      const now = Date.now();
      const lastUpdate = this.progressThrottles.get(fileId) ?? 0;
      if (now - lastUpdate < 100) return;
      this.progressThrottles.set(fileId, now);
    }

    // Atomic update with safety check to prevent TOCTOU race condition
    const currentFile = this.files[fileIndex];
    if (!currentFile) return; // Double-check file still exists

    this.files[fileIndex] = { ...currentFile, ...updates };
    this.files = [...this.files];
  }

  /**
   * Upload a single file
   */
  private async uploadSingleFile(
    fileId: string,
    getFile: (id: string) => UppyFile<Meta, Record<string, never>> | undefined,
    album: string,
    signal?: AbortSignal
  ): Promise<void> {
    // Get current file metadata
    const fileMetadata = this.files.find((f) => f.id === fileId);
    if (!fileMetadata || fileMetadata.uploaded) return;

    const uppyFile = getFile(fileId);
    if (!uppyFile) return;

    // Check if already aborted
    if (signal?.aborted) return;

    // Initialize upload state
    this.updateFileState(fileId, {
      uploading: true,
      progress: 0,
      error: null,
    });

    // Track imageResponse outside try block so catch block can access it
    let imageResponse: Awaited<ReturnType<typeof createImage>> | undefined;

    try {
      // Check abort before expensive operations
      if (signal?.aborted) {
        throw new Error('Upload cancelled');
      }
      const fileData = uppyFile.data as File;

      // Extract metadata (no retry - validation errors should fail immediately)
      const metadata = await this.extractImageMetadata(fileData);

      // Handle preserveExtension flag - strip extension if false
      const filename = fileMetadata.preserveExtension
        ? fileMetadata.filename.trim()
        : stripExtension(fileMetadata.filename.trim());

      // Create image metadata with retry for transient failures
      imageResponse = await retryWithBackoff(
        () =>
          createImage({
            filename,
            album: album.trim(),
            tags: fileMetadata.tags,
            alt: fileMetadata.alt.trim() || undefined,
            nsfw: fileMetadata.nsfw,
            license: fileMetadata.license,
            visibility: fileMetadata.visibility,
            expiration: fileMetadata.expiration,
            strip_metadata: fileMetadata.stripMetadata,
            encrypt: fileMetadata.encrypt,
            embed_license: fileMetadata.embedLicense,
            width: metadata.width,
            height: metadata.height,
            size_bytes: fileData.size,
            content_type: fileData.type,
          }),
        MAX_RETRY_ATTEMPTS,
        signal
      );

      // Update with image metadata
      this.updateFileState(fileId, {
        imageId: imageResponse.id,
        imageUrl: imageResponse.urls.default,
        album,
        filename: imageResponse.filename,
      });

      // Upload file with retry for transient failures
      if (imageResponse.upload) {
        const uploadUrl = imageResponse.upload.upload_url;
        await retryWithBackoff(
          () =>
            uploadImageFile(
              uploadUrl,
              fileData,
              (progress) => {
                this.updateFileState(
                  fileId,
                  {
                    progress: Math.round(progress * 100),
                  },
                  true // Throttle progress updates
                );
              },
              signal // Pass abort signal to XHR
            ),
          MAX_RETRY_ATTEMPTS,
          signal
        );

        // File upload succeeded - track as pending in localStorage (recovery layer)
        // This must happen AFTER successful file upload but BEFORE /complete call
        if (imageResponse.id) {
          addPendingUpload(imageResponse.id);
        }

        // Call /complete endpoint to mark upload as complete and trigger variant generation
        // Use retry logic for transient failures
        // imageResponse must exist here because we're inside imageResponse.upload check
        const imgId = imageResponse.id;
        try {
          await retryWithBackoff(() => completeImageUpload(imgId), MAX_RETRY_ATTEMPTS, signal);

          // Success - remove from pending uploads
          removePendingUpload(imgId);
        } catch (completeError) {
          // Log but don't fail the upload - other recovery layers will handle it
          // (localStorage recovery, cleanup job auto-heal, CDN auto-complete)
          const logger = console;
          logger.warn('Failed to call /complete endpoint, relying on recovery layers', {
            imageId: imgId,
            error: completeError,
          });
          // Keep in pending uploads for localStorage recovery
        }
      }

      // Mark as completed in UI
      this.updateFileState(fileId, {
        uploaded: true,
        uploading: false,
        progress: 100,
      });
    } catch (err) {
      // Upload failed - ensure we don't leave orphaned entries in localStorage
      // Only remove if we have an imageId (metadata was created)
      if (imageResponse?.id) {
        removePendingUpload(imageResponse.id);
      }

      this.updateFileState(fileId, {
        uploading: false,
        error: extractUploadError(err),
      });

      handleError(err, {
        operation: `Upload ${fileMetadata.filename}`,
        component: 'UploadStore',
      });
    } finally {
      // Clean up throttle tracking
      this.progressThrottles.delete(fileId);
    }
  }

  /**
   * Upload all files with continuous concurrent processing
   * Maintains up to UPLOAD_CONCURRENCY uploads running at all times
   */
  async uploadFiles(
    getFile: (id: string) => UppyFile<Meta, Record<string, never>> | undefined,
    album: string,
    onComplete: (successCount: number, failCount: number) => void
  ) {
    if (this.files.length === 0) return;

    const trimmedAlbum = album.trim();
    if (!trimmedAlbum) {
      toast.error('Please select an album');
      return;
    }

    // Check if user is on upload page
    const isOnUploadPage = this.isOnUploadPage();

    // Show background toast if user navigates away from upload page
    if (!isOnUploadPage) {
      this.showBackgroundUploadToast();
    }

    // Create new abort controller for this upload batch
    this.abortController = new AbortController();
    this.uploading = true;

    try {
      const fileIds = this.files.filter((f) => !f.uploaded).map((f) => f.id);
      const queue = [...fileIds];
      const activeUploads = new Set<Promise<void>>();

      // Process queue continuously - always maintain UPLOAD_CONCURRENCY active uploads
      while (queue.length > 0 || activeUploads.size > 0) {
        // Stop processing if aborted
        if (this.abortController.signal.aborted) break;

        // Start new uploads to fill up to UPLOAD_CONCURRENCY
        while (queue.length > 0 && activeUploads.size < UPLOAD_CONCURRENCY) {
          const fileId = queue.shift()!;
          const uploadPromise = this.uploadSingleFile(
            fileId,
            getFile,
            trimmedAlbum,
            this.abortController?.signal
          );

          // Track this upload and remove it when complete
          const trackedPromise = uploadPromise.finally(() => {
            activeUploads.delete(trackedPromise);

            // Update background toast after each upload completes (if shown)
            if (!this.isOnUploadPage() && this.backgroundToastId !== null) {
              this.updateBackgroundToast();
            }
          });

          activeUploads.add(trackedPromise);
        }

        // Wait for at least one upload to complete before continuing
        if (activeUploads.size > 0) {
          await Promise.race(activeUploads);
        }
      }
    } finally {
      this.uploading = false;
      this.abortController = null;
    }

    const successCount = this.files.filter((f) => f.uploaded).length;
    const failCount = this.files.filter((f) => f.error).length;

    // Show completion toast if user is not on upload page
    if (!this.isOnUploadPage()) {
      this.showCompletionToast(successCount, failCount);
    }

    onComplete(successCount, failCount);
  }

  /**
   * Cancel ongoing uploads
   */
  cancelUploads() {
    if (this.abortController) {
      this.abortController.abort();

      // Dismiss background toast if active
      if (this.backgroundToastId !== null) {
        toast.dismiss(this.backgroundToastId);
        this.backgroundToastId = null;
      }

      toast.info('Upload cancelled');
    }
  }

  /**
   * Check if user is currently on the upload page
   */
  private isOnUploadPage(): boolean {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/app/upload';
  }

  /**
   * Show background upload toast with progress
   */
  private showBackgroundUploadToast() {
    if (this.backgroundToastId !== null) return; // Already showing

    const uploadedCount = this.files.filter((f) => f.uploaded).length;
    const totalCount = this.files.length;
    const progress = totalCount > 0 ? (uploadedCount / totalCount) * 100 : 0;

    this.backgroundToastId = toast(BackgroundUploadToast, {
      duration: 0, // Persistent
      props: {
        uploadedCount,
        totalCount,
        progress,
      },
    });
  }

  /**
   * Update background toast with current progress (throttled)
   */
  private updateBackgroundToast() {
    if (this.backgroundToastId === null) return;

    // Throttle updates to max 2 per second
    const now = Date.now();
    if (now - this.lastToastUpdate < 500) return;
    this.lastToastUpdate = now;

    const uploadedCount = this.files.filter((f) => f.uploaded).length;
    const totalCount = this.files.length;
    const progress = totalCount > 0 ? (uploadedCount / totalCount) * 100 : 0;

    // Dismiss old toast and create new one (simpler than trying to update)
    toast.dismiss(this.backgroundToastId);
    this.backgroundToastId = toast(BackgroundUploadToast, {
      duration: 0,
      props: {
        uploadedCount,
        totalCount,
        progress,
      },
    });
  }

  /**
   * Show completion toast with action buttons
   */
  private showCompletionToast(successCount: number, failCount: number) {
    // Dismiss background upload toast
    if (this.backgroundToastId !== null) {
      toast.dismiss(this.backgroundToastId);
      this.backgroundToastId = null;
    }

    // Show completion toast with results
    const toastId = toast(UploadCompleteToast, {
      duration: 10000, // Auto-dismiss after 10 seconds
      props: {
        successCount,
        failCount,
        toastId: 0, // Will be set below
      },
    });

    // Update the toast with its own ID so it can dismiss itself
    toast.dismiss(toastId);
    toast(UploadCompleteToast, {
      duration: 10000,
      props: {
        successCount,
        failCount,
        toastId,
      },
    });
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
   * Dismiss background toast (called when user navigates to upload page)
   */
  dismissBackgroundToast() {
    if (this.backgroundToastId !== null) {
      toast.dismiss(this.backgroundToastId);
      this.backgroundToastId = null;
    }
  }

  /**
   * Reset store
   */
  reset() {
    this.files = [];
    this.uploading = false;
    this.progressThrottles.clear();
    this.dismissBackgroundToast();
  }
}

export const uploadStore = new UploadStore();
