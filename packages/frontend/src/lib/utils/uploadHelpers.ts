import Uppy from '@uppy/core';
import ThumbnailGenerator from '@uppy/thumbnail-generator';
import type { uploadStore as UploadStoreType } from '$lib/stores/upload.svelte';
import toast from '$lib/components/ui/Toast';
import { handleError } from '$lib/utils/errors';
import {
  MAX_FILE_SIZE,
  ALLOWED_FILE_TYPES,
  THUMBNAIL_CONFIG,
  MAX_BULK_IMPORT,
  type LicenseKey,
  type VisibilityKey,
  type ExpirationKey,
} from '@pixflare/config';

/**
 * Sanitize filename to be URL-safe and filesystem-friendly
 */
export function sanitizeFilename(filename: string): string {
  const i = filename.lastIndexOf('.');
  const base =
    (i > 0 ? filename.slice(0, i) : filename)
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9_-]+/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '') || 'image';

  const ext = (i > 0 ? filename.slice(i) : '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  return base + ext;
}

/**
 * Parse URLs from text (supports newlines, commas, spaces as delimiters)
 */
export function parseUrls(text: string): string[] {
  return text
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((s) => {
      try {
        const u = new URL(s);
        return /^https?:$/.test(u.protocol);
      } catch {
        return false;
      }
    });
}

/**
 * Create and configure Uppy instance with file sync
 */
export function createUppy(
  uploadStore: typeof UploadStoreType,
  sanitizeFn: (filename: string) => string,
  getBulkSettings: () => {
    tags: string[];
    nsfw: boolean;
    license: LicenseKey;
    visibility: VisibilityKey;
    expiration: ExpirationKey;
    stripMetadata: boolean;
    preserveExtension: boolean;
  }
) {
  const syncFromUppy = (uppy: Uppy) => {
    const files = uppy.getFiles();
    const bulkSettings = getBulkSettings();
    uploadStore.updateFilesList(files, sanitizeFn, bulkSettings);
  };

  const uppy = new Uppy({
    restrictions: {
      maxFileSize: MAX_FILE_SIZE,
      allowedFileTypes: ALLOWED_FILE_TYPES as unknown as string[],
    },
    autoProceed: false,
  }).use(ThumbnailGenerator, {
    thumbnailWidth: THUMBNAIL_CONFIG.width,
    thumbnailHeight: THUMBNAIL_CONFIG.height,
    waitForThumbnailsBeforeUpload: false,
  });

  // Unified sync handler for both added and removed
  uppy.on('files-added', () => syncFromUppy(uppy));
  uppy.on('file-removed', () => syncFromUppy(uppy));
  uppy.on('thumbnail:generated', (file, preview) => {
    uploadStore.updateFile(file.id, { preview });
  });
  uppy.on('thumbnail:error', (file, error) => {
    uploadStore.updateFile(file.id, {
      error: 'Image could not be loaded — file may be corrupted or invalid',
    });
    handleError(error, { operation: 'Generate thumbnail', component: 'UploadHelpers' });
  });

  return uppy;
}

/**
 * Add an image file to Uppy with proper error handling
 */
export function addImageFile(uppy: Uppy, file: File) {
  if (!uppy) {
    handleError(new Error('Uppy not initialized'), {
      operation: 'Add image file',
      component: 'UploadHelpers',
      toast: 'Upload system not ready',
    });
    return;
  }

  try {
    uppy.addFile({
      name: file.name,
      type: file.type,
      data: file,
    });
  } catch (err) {
    if ((err as Error & { isRestriction?: boolean }).isRestriction) {
      // Uppy restriction errors (duplicate, size, type) have user-friendly messages
      toast.warning((err as Error).message);
    } else {
      handleError(err, {
        operation: 'Add image file',
        component: 'UploadHelpers',
        toast: `Failed to add "${file.name}"`,
      });
    }
  }
}

/**
 * Add window event listener with cleanup
 */
export function onWindow<K extends keyof WindowEventMap>(
  type: K,
  cb: (e: WindowEventMap[K]) => void
) {
  window.addEventListener(type, cb as EventListener);
  return () => window.removeEventListener(type, cb as EventListener);
}

/**
 * Import an image from a URL with timeout protection
 */
export async function importImageFromURL(
  uppy: Uppy,
  url: string,
  { silent = false }: { silent?: boolean } = {}
): Promise<void> {
  let toastId: number | undefined;
  const abortController = new AbortController();
  let timeoutId: number | undefined;

  try {
    if (!silent) {
      toastId = toast.info('Fetching image from URL...', { duration: 0 });
    }

    // Set 60 second timeout for fetch
    timeoutId = window.setTimeout(() => {
      abortController.abort();
    }, 60000);

    const res = await fetch(url, { signal: abortController.signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`Failed to fetch image: ${res.statusText}`);

    // Check Content-Type header before downloading
    const contentType = res.headers.get('content-type');
    if (contentType && !contentType.startsWith('image/')) {
      throw new Error('URL does not point to an image');
    }

    const blob = await res.blob();

    // Double-check blob type after download
    if (!blob.type.startsWith('image/')) {
      throw new Error('URL does not point to an image');
    }

    const path = new URL(url).pathname;
    const filename = path.split('/').pop() || `imported-${Date.now()}.${blob.type.split('/')[1]}`;
    addImageFile(uppy, new File([blob], filename, { type: blob.type }));

    if (!silent && toastId !== undefined) {
      toast.dismiss(toastId);
      toast.success('Image imported successfully');
    }
  } catch (err) {
    if (timeoutId) clearTimeout(timeoutId);
    if (toastId !== undefined) {
      toast.dismiss(toastId);
    }

    let toastMsg: string | boolean | undefined;
    if (!silent) {
      toastMsg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Image import timed out — URL may be too slow or unreachable'
          : true;
    }

    handleError(err, {
      operation: 'Import image from URL',
      component: 'UploadHelpers',
      toast: toastMsg,
    });
    throw err;
  }
}

/**
 * Import multiple images from URLs
 */
export async function importManyImages(
  uppy: Uppy,
  urls: string[],
  maxBulkImport: number = MAX_BULK_IMPORT
): Promise<void> {
  if (!urls.length) return;

  const list = urls.slice(0, maxBulkImport);
  if (urls.length > maxBulkImport) {
    toast.warning(`Limiting import to ${maxBulkImport} images`);
  }

  const toastId = toast.info(`Fetching ${list.length} image(s) from URLs...`, { duration: 0 });

  let ok = 0,
    bad = 0;
  for (const u of list) {
    try {
      await importImageFromURL(uppy, u, { silent: true });
      ok++;
    } catch {
      bad++;
    }
  }

  toast.dismiss(toastId);

  if (ok) toast.success(`Successfully imported ${ok} image(s)`);
  if (bad) toast.error(`Failed to import ${bad} image(s)`);
}

/**
 * Handle paste events for images and URLs
 */
export async function handleImagePaste(e: ClipboardEvent, uppy: Uppy | null): Promise<void> {
  if (!uppy) return;

  const t = e.target as HTMLElement | null;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

  const items = e.clipboardData?.items;
  const text = e.clipboardData?.getData('text/plain')?.trim();
  if (!items && !text) return;

  e.preventDefault();

  try {
    // Check for images first
    let pastedImages = 0;
    if (items) {
      const itemsArray = Array.from(items);
      for (let i = 0; i < itemsArray.length; i++) {
        const item = itemsArray[i];
        if (!item.type.startsWith('image/')) continue;
        const blob = item.getAsFile();
        if (!blob) continue;
        const ext = item.type.split('/')[1];
        addImageFile(
          uppy,
          new File([blob], `pasted-${Date.now()}-${i}.${ext}`, { type: item.type })
        );
        pastedImages++;
      }
    }

    if (pastedImages > 0) {
      toast.success(`${pastedImages} image${pastedImages > 1 ? 's' : ''} pasted from clipboard`);
      return;
    }

    // Then check for URLs
    if (text && (!items || !Array.from(items).some((i) => i.type.startsWith('image/')))) {
      const urls = parseUrls(text);
      if (urls.length === 1) {
        try {
          await importImageFromURL(uppy, urls[0]);
        } catch {
          // Already logged and toasted inside importImageFromURL
        }
      } else if (urls.length > 1) {
        await importManyImages(uppy, urls);
      } else {
        toast.error('No valid image URLs found in clipboard');
      }
    }
  } catch (err) {
    handleError(err, {
      operation: 'Paste from clipboard',
      component: 'UploadHelpers',
      toast: 'Failed to paste from clipboard',
    });
  }
}
