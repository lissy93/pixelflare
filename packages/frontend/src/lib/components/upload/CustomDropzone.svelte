<script lang="ts">
  import { Upload, Link, Clipboard, Plus, Monitor, Camera, Archive } from 'lucide-svelte';
  import type Uppy from '@uppy/core';
  import JSZip from 'jszip';
  import toast from '$lib/components/ui/Toast/toast.svelte';
  import CameraModal from './CameraModal.svelte';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    uppy: Uppy | null;
    onImportFromURL: () => void;
    onActualImportFromURL?: (url: string) => Promise<void>;
    onActualBulkImport?: (urls: string[]) => Promise<void>;
    miniView?: boolean;
    lessPadding?: boolean;
    hideButtons?: boolean;
  }

  const {
    uppy,
    onImportFromURL,
    onActualImportFromURL,
    onActualBulkImport,
    miniView,
    lessPadding = false,
    hideButtons = false,
  }: Props = $props();

  let isDragging = $state(false);
  let fileInputRef = $state<HTMLInputElement>();
  let zipInputRef = $state<HTMLInputElement>();

  const isMac =
    typeof navigator !== 'undefined' &&
    (navigator.platform || '').toUpperCase().indexOf('MAC') >= 0;

  const pasteShortcutText = $derived(isMac ? '⌘V' : 'Ctrl+V');

  function isZipFile(file: File): boolean {
    return (
      file.type === 'application/zip' ||
      file.type === 'application/x-zip-compressed' ||
      file.name.toLowerCase().endsWith('.zip')
    );
  }

  function getMimeTypeFromExtension(filename: string): string {
    const ext = filename.match(/\.([^.]+)$/i)?.[1]?.toLowerCase();
    const mimeMap: Record<string, string> = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      avif: 'image/avif',
      gif: 'image/gif',
      svg: 'image/svg+xml',
      heic: 'image/heic',
      heif: 'image/heif',
    };
    return mimeMap[ext || ''] || 'application/octet-stream';
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    isDragging = true;
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    isDragging = false;
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    isDragging = false;

    if (!uppy) return;

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (isZipFile(file)) {
        handleZipImport(file);
      } else if (file.type.startsWith('image/')) {
        try {
          uppy.addFile({
            name: file.name,
            type: file.type,
            data: file,
          });
        } catch (err) {
          const error = err as Error;
          console.error('Failed to add file:', error);
          if (error.message && error.message.includes('duplicate')) {
            toast.warning(`"${file.name}" is already in the upload queue`);
          } else {
            toast.error(`Failed to add "${file.name}"`);
          }
        }
      }
    });
  }

  function handleFileSelect(e: Event) {
    if (!uppy) return;

    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (isZipFile(file)) {
        handleZipImport(file);
      } else if (file.type.startsWith('image/')) {
        try {
          uppy.addFile({
            name: file.name,
            type: file.type,
            data: file,
          });
        } catch (err) {
          const error = err as Error;
          console.error('Failed to add file:', error);
          if (error.message && error.message.includes('duplicate')) {
            toast.warning(`"${file.name}" is already in the upload queue`);
          } else {
            toast.error(`Failed to add "${file.name}"`);
          }
        }
      }
    });

    target.value = '';
  }

  function handleBrowseClick() {
    fileInputRef?.click();
  }

  function parseUrls(text: string): string[] {
    const potentialUrls = text
      .split(/[\n,\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const validUrls: string[] = [];

    for (const urlStr of potentialUrls) {
      try {
        const url = new URL(urlStr);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          validUrls.push(urlStr);
        }
      } catch {
        continue;
      }
    }

    return validUrls;
  }

  async function handlePaste() {
    if (!uppy) return;

    try {
      // Try to use navigator.clipboard.read() first for image data and text
      const items = await navigator.clipboard.read();
      let imageCount = 0;
      let hasImageData = false;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            hasImageData = true;
            const blob = await item.getType(type);
            // Use index and timestamp to ensure unique filenames
            const file = new File([blob], `pasted-${Date.now()}-${i}.${type.split('/')[1]}`, {
              type,
            });

            uppy.addFile({
              name: file.name,
              type: file.type,
              data: file,
            });
            imageCount++;
          }
        }
      }

      // If images were found, show success
      if (imageCount > 0) {
        toast.success(`${imageCount} image${imageCount > 1 ? 's' : ''} pasted from clipboard`);
        return;
      }

      // No image data found, try reading text for URLs
      if (!hasImageData) {
        try {
          const text = await navigator.clipboard.readText();
          if (text.trim()) {
            const urls = parseUrls(text);

            if (urls.length === 1 && onActualImportFromURL) {
              await onActualImportFromURL(urls[0]);
              return;
            } else if (urls.length > 1 && onActualBulkImport) {
              await onActualBulkImport(urls);
              return;
            } else if (urls.length > 0) {
              // Fallback: open import modal if callbacks not provided
              toast.info('URLs detected. Please use the Import from URL button.');
              return;
            }
          }
        } catch {
          // Text reading failed, continue to show warning
        }
      }

      // No clipboard content found - show helpful message
      toast.warning('No images found in clipboard. Try using Ctrl+V or drag & drop files instead.');
    } catch (err) {
      console.error('Failed to paste from clipboard:', err);
      // If permission denied or API not supported, suggest alternatives
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        toast.error(
          'Clipboard access denied. Please grant clipboard permissions or use Ctrl+V instead.'
        );
      } else {
        toast.warning('Unable to access clipboard. Try using Ctrl+V or drag & drop files instead.');
      }
    }
  }

  async function captureScreenshot() {
    if (!uppy) return;

    let stream: MediaStream | null = null;

    try {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        toast.error(t(m.toast_screenshot_notSupported));
        return;
      }

      stream = await navigator.mediaDevices.getDisplayMedia({ video: true });

      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();
      await new Promise((resolve) => (video.onloadedmetadata = resolve));
      await new Promise((resolve) => setTimeout(resolve, 100));

      if (video.videoWidth === 0 || video.videoHeight === 0) {
        throw new Error('Invalid video dimensions');
      }

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');

      if (!ctx) throw new Error('Failed to get canvas context');

      ctx.drawImage(video, 0, 0);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png', 0.95);
      });

      if (!blob) throw new Error('Failed to create image blob');

      const file = new File([blob], `screenshot-${Date.now()}.png`, { type: 'image/png' });
      uppy.addFile({ name: file.name, type: file.type, data: file });

      toast.success(t(m.toast_screenshot_success));
    } catch (err) {
      const error = err as Error & { name: string };
      if (error.name === 'AbortError') return;

      console.error('Failed to capture screenshot:', error);

      if (error.name === 'NotAllowedError') {
        toast.error(t(m.toast_screenshot_permissionDenied));
      } else if (error.name === 'NotFoundError') {
        toast.error(t(m.toast_screenshot_noScreen));
      } else if (error.message?.includes('duplicate')) {
        toast.warning(t(m.toast_screenshot_alreadyQueued));
      } else {
        handleError(error, { operation: 'Capture screenshot', component: 'CustomDropzone' });
        toast.error(t(m.toast_screenshot_error));
      }
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
    }
  }

  async function handleZipImport(zipFile: File) {
    if (!uppy) return;

    const MAX_ZIP_SIZE = 500 * 1024 * 1024;
    if (zipFile.size > MAX_ZIP_SIZE) {
      toast.error(t(m.toast_zip_tooLarge));
      return;
    }

    try {
      const zip = await JSZip.loadAsync(zipFile);
      const imageExtensions = /\.(jpe?g|png|webp|avif|gif|svg|heic|heif)$/i;
      let addedCount = 0;

      const filePromises = Object.keys(zip.files).map(async (filename) => {
        const file = zip.files[filename];

        if (file.dir) return;
        if (!imageExtensions.test(filename)) return;

        const sanitizedFilename = filename.split('/').pop()?.replace(/\.\./g, '') || filename;
        if (!sanitizedFilename) return;

        try {
          const blob = await file.async('blob');
          const mimeType = blob.type || getMimeTypeFromExtension(filename);
          const imageFile = new File([blob], sanitizedFilename, { type: mimeType });

          uppy.addFile({
            name: imageFile.name,
            type: imageFile.type,
            data: imageFile,
          });

          addedCount++;
        } catch (err) {
          const error = err as Error;
          if (error.message?.includes('duplicate')) {
            console.warn(`Skipping duplicate file: ${sanitizedFilename}`);
          } else {
            console.error(`Failed to add file ${sanitizedFilename}:`, error);
          }
        }
      });

      await Promise.all(filePromises);

      if (addedCount === 0) {
        toast.warning(t(m.toast_zip_noImages));
      } else {
        toast.success(t(m.toast_zip_success, { count: addedCount }));
      }
    } catch (err) {
      const error = err as Error;
      console.error('Failed to process ZIP file:', error);

      if (error.message?.includes('Encrypted') || error.message?.includes('password')) {
        toast.error(t(m.toast_zip_corrupted));
      } else {
        handleError(error, { operation: 'Import from ZIP', component: 'CustomDropzone' });
        toast.error(t(m.toast_zip_error));
      }
    }
  }

  async function handleZipSelect(e: Event) {
    if (!uppy) return;

    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    if (files.length === 1 && isZipFile(files[0])) {
      await handleZipImport(files[0]);
    } else {
      let addedCount = 0;

      Array.from(files).forEach((file) => {
        if (file.type.startsWith('image/')) {
          try {
            uppy.addFile({
              name: file.name,
              type: file.type,
              data: file,
            });
            addedCount++;
          } catch (err) {
            const error = err as Error;
            if (error.message?.includes('duplicate')) {
              console.warn(`Skipping duplicate file: ${file.name}`);
            } else {
              console.error(`Failed to add file ${file.name}:`, error);
            }
          }
        }
      });

      if (addedCount === 0) {
        toast.warning(t(m.toast_folder_noImages));
      } else {
        toast.success(t(m.toast_folder_success, { count: addedCount }));
      }
    }

    target.value = '';
  }

  function handleZipClick() {
    zipInputRef?.click();
  }

  let showCameraModal = $state(false);
</script>

<input
  type="file"
  bind:this={fileInputRef}
  onchange={handleFileSelect}
  accept="image/*,.zip,application/zip,application/x-zip-compressed"
  multiple
  class="hidden"
/>

<input
  type="file"
  bind:this={zipInputRef}
  onchange={handleZipSelect}
  webkitdirectory
  multiple
  class="hidden"
/>

{#if !uppy}
  <!-- Skeleton loader while uppy initializes -->
  <div class="space-y-4">
    <div class="card bg-base-200 border-2 border-dashed border-base-content/20 animate-pulse">
      <div
        class="card-body items-center text-center p-4 {miniView || lessPadding
          ? 'sm:py-6'
          : 'sm:py-16'}"
      >
        {#if miniView}
          <div class="w-8 h-8 bg-base-300 rounded mb-2"></div>
          <div class="h-4 bg-base-300 rounded w-32 mb-1"></div>
          <div class="h-3 bg-base-300 rounded w-56"></div>
        {:else}
          <div class="w-16 h-16 bg-base-300 rounded mb-4"></div>
          <div class="h-7 bg-base-300 rounded w-72 max-w-full mb-2"></div>
          <div class="h-6 bg-base-300 rounded w-full max-w-2xl {hideButtons ? 'mb-4' : ''}"></div>
          {#if !hideButtons}
            <div class="h-4 bg-base-300 rounded w-96 max-w-full"></div>
          {/if}
        {/if}
      </div>
    </div>
    {#if !hideButtons}
      <div class="{miniView ? 'flex flex-col' : 'grid grid-cols-1 md:grid-cols-3'} gap-3">
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
      </div>
    {/if}
  </div>
{:else}
  <!-- Actual dropzone -->
  <div class="space-y-4">
    <!-- Dropzone -->
    <div
      role="button"
      tabindex="0"
      class="card bg-base-200 border-2 border-dashed transition-all duration-200
           {isDragging
        ? 'border-primary bg-primary/10 scale-[0.99]'
        : 'border-base-content/20 hover:border-primary/50'}"
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      ondrop={handleDrop}
      onclick={handleBrowseClick}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBrowseClick();
        }
      }}
    >
      <div
        class="card-body items-center text-center p-4 {miniView || lessPadding
          ? 'sm:py-6 gap-0'
          : 'sm:py-16'}"
      >
        {#if miniView}
          <Plus class="w-8 h-8 opacity-40 mb-2" />
          <h3 class="text-base font-semibold mb-1">
            {isDragging ? t(m.upload_dropZoneAddMoreDragging) : t(m.upload_dropZoneAddMore)}
          </h3>
          <p class="text-xs opacity-70">
            {t(m.upload_dropZoneAddMoreSubtitle, { shortcut: pasteShortcutText })}
          </p>
        {:else}
          <Upload class="{lessPadding ? 'w-12 h-12' : 'w-16 h-16'} opacity-40 mb-4" />
          <h3 class="text-xl font-semibold mb-2">
            {isDragging ? t(m.upload_dropZoneTitleDragging) : t(m.upload_dropZoneTitle)}
          </h3>
          <p class="text-md opacity-70 mb-4">
            {t(m.upload_dropZoneSubtitle, { shortcut: pasteShortcutText })}
          </p>
          {#if !hideButtons}
            <p class="text-xs opacity-50">
              {t(m.upload_supportedFormatsLong)}
            </p>
          {/if}
        {/if}
      </div>
    </div>

    {#if !hideButtons}
      <!-- Alternative Upload Methods -->
      <div
        class="{miniView
          ? 'flex flex-col'
          : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3'} gap-3"
      >
        <button
          type="button"
          onclick={handleBrowseClick}
          class="btn {miniView ? 'btn-sm rounded-sm' : ''} btn-secondary btn-soft gap-2"
        >
          <Upload class="w-4 h-4" />
          {t(m.upload_browseFiles)}
        </button>

        <button
          type="button"
          onclick={onImportFromURL}
          class="btn {miniView ? 'btn-sm  rounded-sm' : ''} btn-secondary btn-soft gap-2"
        >
          <Link class="w-4 h-4" />
          {t(m.upload_importFromUrl)}
        </button>

        <button
          type="button"
          onclick={handleZipClick}
          class="btn {miniView ? 'btn-sm  rounded-sm' : ''} btn-secondary btn-soft gap-2"
          title={t(m.upload_importFolderOrZipTooltip)}
        >
          <Archive class="w-4 h-4" />
          {t(m.upload_importFolderOrZip)}
        </button>

        {#if !miniView}
          <button
            type="button"
            onclick={handlePaste}
            class="btn {miniView ? 'btn-sm  rounded-sm' : ''} btn-secondary btn-soft gap-2"
          >
            <Clipboard class="w-4 h-4" />
            {t(m.upload_pasteFromClipboard)}
          </button>
          <button
            type="button"
            onclick={captureScreenshot}
            class="btn btn-secondary btn-soft gap-2"
            title={t(m.upload_captureScreenshotTooltip)}
          >
            <Monitor class="w-4 h-4" />
            {t(m.upload_captureScreenshot)}
          </button>

          <button
            type="button"
            onclick={() => (showCameraModal = true)}
            class="btn btn-secondary btn-soft gap-2"
            title={t(m.upload_takePhotoTooltip)}
          >
            <Camera class="w-4 h-4" />
            {t(m.upload_takePhoto)}
          </button>
        {/if}
      </div>
    {/if}
  </div>
{/if}

<!-- Camera Modal -->
<CameraModal isOpen={showCameraModal} {uppy} onClose={() => (showCameraModal = false)} />
