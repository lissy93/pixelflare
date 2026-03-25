import type { UppyFile, Meta } from '@uppy/core';
import { createImage, uploadImageFile, completeImageUpload, deleteImage } from '$lib/api/client';
import { handleError, handleWarn, getUserMessage } from '$lib/utils/errors';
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

const UPLOAD_CONCURRENCY = 5;
const MAX_RETRY_ATTEMPTS = 3;

function isRetryableError(err: unknown): boolean {
  if (!err) return false;

  if (err instanceof Error) {
    const message = err.message.toLowerCase();
    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('connection')
    ) {
      return true;
    }
    if (message.includes('timeout') && !message.includes('abort')) {
      return true;
    }
  }

  if (typeof err === 'object' && err !== null) {
    const apiError = err as { status?: number };
    if (apiError.status) {
      return apiError.status >= 500 || apiError.status === 429;
    }
  }

  return false;
}

// Exponential backoff: 1s, 2s, 4s
async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  maxAttempts: number = MAX_RETRY_ATTEMPTS,
  signal?: AbortSignal
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      if (signal?.aborted) throw new Error('Upload cancelled');
      return await operation();
    } catch (err) {
      lastError = err;
      if (signal?.aborted) throw err;

      const isLastAttempt = attempt === maxAttempts - 1;
      if (!isRetryableError(err) || isLastAttempt) throw err;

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
  nsfw: boolean;
  license: LicenseKey;
  visibility: VisibilityKey;
  expiration: ExpirationKey;
  stripMetadata: boolean;
  preserveExtension: boolean;
  encrypt: boolean;
  embedLicense: boolean;
  manuallyModified: Set<string>;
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
          nsfw: bulkSettings?.nsfw ?? DEFAULT_NSFW,
          license: bulkSettings?.license ?? DEFAULT_LICENSE,
          visibility: bulkSettings?.visibility ?? DEFAULT_VISIBILITY,
          expiration: bulkSettings?.expiration ?? DEFAULT_EXPIRATION,
          stripMetadata: bulkSettings?.stripMetadata ?? DEFAULT_STRIP_METADATA,
          preserveExtension: bulkSettings?.preserveExtension ?? DEFAULT_PRESERVE_EXTENSION,
          encrypt: false,
          embedLicense: false,
          manuallyModified: new Set<string>(),
          preview: file.preview,
          uploading: false,
          progress: 0,
          uploaded: false,
          error: null,
        }
      );
    });
  }

  // Throttle progress updates to max 10/sec to avoid excessive re-renders.
  // Never throttle 100% progress to avoid appearing stuck at 99%.
  updateFile(fileId: string, updates: Partial<FileMetadata>, throttle = false): void {
    const fileIndex = this.files.findIndex((f) => f.id === fileId);
    if (fileIndex === -1) return;

    if (throttle && updates.progress !== undefined && updates.progress !== 100) {
      const now = Date.now();
      const lastUpdate = this.progressThrottles.get(fileId) ?? 0;
      if (now - lastUpdate < 100) return;
      this.progressThrottles.set(fileId, now);
    }

    // Safety check to prevent TOCTOU race condition
    const currentFile = this.files[fileIndex];
    if (!currentFile) return;

    this.files[fileIndex] = { ...currentFile, ...updates };
    this.files = [...this.files];
  }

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

  private async uploadSingleFile(
    fileId: string,
    getFile: (id: string) => UppyFile<Meta, Record<string, never>> | undefined,
    album: string,
    signal?: AbortSignal
  ): Promise<void> {
    const fileMetadata = this.files.find((f) => f.id === fileId);
    if (!fileMetadata || fileMetadata.uploaded) return;
    if (fileMetadata.error) return;

    const uppyFile = getFile(fileId);
    if (!uppyFile) return;
    if (signal?.aborted) return;

    this.updateFile(fileId, {
      uploading: true,
      progress: 0,
      error: null,
    });

    let imageResponse: Awaited<ReturnType<typeof createImage>> | undefined;

    try {
      if (signal?.aborted) {
        throw new Error('Upload cancelled');
      }
      const fileData = uppyFile.data as File;

      const metadata = await this.extractImageMetadata(fileData);

      const filename = fileMetadata.preserveExtension
        ? fileMetadata.filename.trim()
        : stripExtension(fileMetadata.filename.trim());

      // On retry, clean up the orphaned server entry from the previous failed attempt
      if (fileMetadata.imageId) {
        try {
          await deleteImage(fileMetadata.imageId);
        } catch {
          // Best-effort cleanup — server cleanup job will catch it if this fails
        }
        this.updateFile(fileId, { imageId: undefined, imageUrl: undefined });
      }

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

      this.updateFile(fileId, {
        imageId: imageResponse.id,
        imageUrl: imageResponse.urls.default,
        album,
        filename: imageResponse.filename,
      });

      if (imageResponse.upload) {
        const uploadUrl = imageResponse.upload.upload_url;
        await retryWithBackoff(
          () =>
            uploadImageFile(
              uploadUrl,
              fileData,
              (progress) => {
                this.updateFile(fileId, { progress: Math.round(progress * 100) }, true);
              },
              signal
            ),
          MAX_RETRY_ATTEMPTS,
          signal
        );

        // Track as pending AFTER file upload but BEFORE /complete call (recovery layer)
        if (imageResponse.id) {
          addPendingUpload(imageResponse.id);
        }

        const imgId = imageResponse.id;
        try {
          await retryWithBackoff(() => completeImageUpload(imgId), MAX_RETRY_ATTEMPTS, signal);
          removePendingUpload(imgId);
        } catch (completeError) {
          // Don't fail the upload — recovery layers (localStorage, cleanup job) will handle it
          handleWarn(completeError, {
            operation: 'Complete upload',
            component: 'UploadStore',
            meta: { imageId: imgId },
          });
        }
      }

      this.updateFile(fileId, {
        uploaded: true,
        uploading: false,
        progress: 100,
      });
    } catch (err) {
      if (imageResponse?.id) {
        removePendingUpload(imageResponse.id);
      }

      this.updateFile(fileId, {
        uploading: false,
        error: getUserMessage(err),
      });

      handleError(err, {
        operation: `Upload ${fileMetadata.filename}`,
        component: 'UploadStore',
      });
    } finally {
      this.progressThrottles.delete(fileId);
    }
  }

  // Maintains up to UPLOAD_CONCURRENCY active uploads at all times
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

    if (!this.isOnUploadPage()) {
      this.showBackgroundUploadToast();
    }

    this.abortController = new AbortController();
    this.uploading = true;

    try {
      const fileIds = this.files.filter((f) => !f.uploaded).map((f) => f.id);
      const queue = [...fileIds];
      const activeUploads = new Set<Promise<void>>();

      while (queue.length > 0 || activeUploads.size > 0) {
        if (this.abortController.signal.aborted) break;

        while (queue.length > 0 && activeUploads.size < UPLOAD_CONCURRENCY) {
          const fileId = queue.shift()!;
          const uploadPromise = this.uploadSingleFile(
            fileId,
            getFile,
            trimmedAlbum,
            this.abortController?.signal
          );

          const trackedPromise = uploadPromise.finally(() => {
            activeUploads.delete(trackedPromise);
            if (!this.isOnUploadPage() && this.backgroundToastId !== null) {
              this.updateBackgroundToast();
            }
          });

          activeUploads.add(trackedPromise);
        }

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

    if (!this.isOnUploadPage()) {
      this.showCompletionToast(successCount, failCount);
    }

    onComplete(successCount, failCount);
  }

  cancelUploads() {
    if (this.abortController) {
      this.abortController.abort();
      if (this.backgroundToastId !== null) {
        toast.dismiss(this.backgroundToastId);
        this.backgroundToastId = null;
      }

      toast.info('Upload cancelled');
    }
  }

  private isOnUploadPage(): boolean {
    if (typeof window === 'undefined') return false;
    return window.location.pathname === '/app/upload';
  }

  private getUploadProgress() {
    const uploadedCount = this.files.filter((f) => f.uploaded).length;
    const totalCount = this.files.length;
    return {
      uploadedCount,
      totalCount,
      progress: totalCount > 0 ? (uploadedCount / totalCount) * 100 : 0,
    };
  }

  private showBackgroundUploadToast() {
    if (this.backgroundToastId !== null) return;

    this.backgroundToastId = toast(BackgroundUploadToast, {
      duration: 0,
      props: this.getUploadProgress(),
    });
  }

  // Throttled to max 2/sec — dismiss and re-create (simpler than in-place update)
  private updateBackgroundToast() {
    if (this.backgroundToastId === null) return;

    const now = Date.now();
    if (now - this.lastToastUpdate < 500) return;
    this.lastToastUpdate = now;

    toast.dismiss(this.backgroundToastId);
    this.backgroundToastId = toast(BackgroundUploadToast, {
      duration: 0,
      props: this.getUploadProgress(),
    });
  }

  private showCompletionToast(successCount: number, failCount: number) {
    this.dismissBackgroundToast();

    const ref = { id: 0 };
    ref.id = toast(UploadCompleteToast, {
      duration: 10000,
      props: {
        successCount,
        failCount,
        onDismiss: () => toast.dismiss(ref.id),
      },
    });
  }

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

  clearCompleted(removeFile: (id: string) => void) {
    const completedIds = this.files.filter((f) => f.uploaded).map((f) => f.id);

    completedIds.forEach((id) => {
      removeFile(id);
    });

    this.files = this.files.filter((f) => !f.uploaded);
  }

  dismissBackgroundToast() {
    if (this.backgroundToastId !== null) {
      toast.dismiss(this.backgroundToastId);
      this.backgroundToastId = null;
    }
  }

  reset() {
    this.files = [];
    this.uploading = false;
    this.progressThrottles.clear();
    this.dismissBackgroundToast();
  }
}

export const uploadStore = new UploadStore();
