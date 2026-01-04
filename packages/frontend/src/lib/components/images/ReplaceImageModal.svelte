<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, Upload, Image as ImageIcon, AlertCircle } from 'lucide-svelte';
  import type { ImageResource } from '$shared/types';
  import { replaceImage, uploadImageFile, completeImageUpload } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    image: ImageResource | null;
    onSuccess: () => void;
    onCancel: () => void;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), image, onSuccess, onCancel }: Props = $props();
  /* eslint-enable prefer-const */

  let dialogRef = $state<HTMLDivElement>();
  let fileInputRef = $state<HTMLInputElement>();
  let previousActiveElement: Element | null = null;

  let selectedFile = $state<File | null>(null);
  let previewUrl = $state<string | null>(null);
  let isDragging = $state(false);
  let uploading = $state(false);
  let uploadProgress = $state(0);
  let errorMessage = $state<string | null>(null);

  // Extract metadata from file
  async function extractFileMetadata(file: File): Promise<{
    width?: number;
    height?: number;
  }> {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/')) {
        resolve({});
        return;
      }

      const img = new Image();
      const objectUrl = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ width: img.width, height: img.height });
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({});
      };

      img.src = objectUrl;
    });
  }

  // Handle file selection
  async function handleFileSelect(file: File) {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      errorMessage = 'Please select a valid image file';
      return;
    }

    // Validate file size (100MB max)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      errorMessage = 'File size must be less than 100MB';
      return;
    }

    // Revoke previous preview URL before creating new one (prevent memory leak)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }

    selectedFile = file;
    errorMessage = null;

    // Create new preview
    previewUrl = URL.createObjectURL(file);
  }

  // File input change handler
  function handleFileInputChange(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }

  // Drag and drop handlers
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

    const file = e.dataTransfer?.files[0];
    if (file) {
      handleFileSelect(file);
    }
  }

  // Replace image
  async function handleReplace() {
    if (!image || !selectedFile || uploading) return;

    uploading = true;
    uploadProgress = 0;
    errorMessage = null;

    try {
      // Extract file metadata
      const metadata = await extractFileMetadata(selectedFile);

      // Call replace API
      const updatedImage = await replaceImage(image.id, {
        content_type: selectedFile.type,
        size_bytes: selectedFile.size,
        width: metadata.width,
        height: metadata.height,
      });

      if (!updatedImage.upload?.upload_url) {
        throw new Error('No upload URL received');
      }

      // Upload file
      await uploadImageFile(updatedImage.upload.upload_url, selectedFile, (progress) => {
        uploadProgress = progress * 100;
      });

      // Mark as complete
      await completeImageUpload(image.id);

      toast.success('Image replaced successfully');
      isOpen = false;
      onSuccess();
    } catch (err) {
      handleError(err, {
        operation: 'Replace image',
        component: 'ReplaceImageModal',
      });
      errorMessage = err instanceof Error ? err.message : 'Failed to replace image';
    } finally {
      uploading = false;
    }
  }

  function handleCancel() {
    if (uploading) return;
    isOpen = false;
    onCancel();
  }

  // Cleanup preview URL
  $effect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  });

  // Reset state when modal closes
  $effect(() => {
    if (!isOpen) {
      selectedFile = null;
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      previewUrl = null;
      uploadProgress = 0;
      errorMessage = null;
    }
  });

  // Handle escape key and focus management
  $effect(() => {
    if (isOpen) {
      previousActiveElement = document.activeElement;

      if (dialogRef) {
        dialogRef.focus();
      }

      document.body.style.overflow = 'hidden';

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen && !uploading) {
          e.preventDefault();
          handleCancel();
        }
      };

      window.addEventListener('keydown', handleEscape);

      return () => {
        window.removeEventListener('keydown', handleEscape);
        document.body.style.overflow = '';

        if (previousActiveElement instanceof HTMLElement) {
          previousActiveElement.focus();
        }
      };
    }
  });
</script>

{#if isOpen && image}
  <div
    class="modal modal-open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="replace-dialog-title"
    transition:fade={{ duration: 200 }}
  >
    <div
      bind:this={dialogRef}
      class="modal-box max-w-2xl"
      role="document"
      tabindex="-1"
      transition:fly={{ y: -20, duration: 300 }}
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-4">
        <h3 id="replace-dialog-title" class="text-xl font-semibold">{t(m.images_replaceImage)}</h3>
        <button
          type="button"
          class="btn btn-sm btn-circle btn-ghost"
          onclick={handleCancel}
          disabled={uploading}
          aria-label={t(m.common_closeDialog)}
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Current Image Preview -->
      <div class="mb-6">
        <p class="text-sm text-base-content/70 mb-2">Current image:</p>
        <div class="flex items-center gap-4 p-3 bg-base-200 rounded-lg">
          <div class="avatar">
            <div class="w-16 h-16 rounded">
              <img src={image.urls.default} alt={image.alt || image.filename} />
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-medium truncate">{image.filename}</p>
            <p class="text-sm text-base-content/60">
              {image.info.width}×{image.info.height} • {(
                (image.info.size_bytes || 0) /
                1024
              ).toFixed(0)} KB
            </p>
          </div>
        </div>
      </div>

      <!-- File Upload Area -->
      <div class="mb-6">
        <p class="text-sm text-base-content/70 mb-2">New image file:</p>

        {#if !selectedFile}
          <div
            role="button"
            tabindex="0"
            class="border-2 border-dashed rounded-lg p-8 text-center transition-colors {isDragging
              ? 'border-primary bg-primary/5'
              : 'border-base-300'}"
            ondragover={handleDragOver}
            ondragleave={handleDragLeave}
            ondrop={handleDrop}
            aria-label={t(m.upload_dropZoneAria)}
          >
            <Upload class="w-12 h-12 mx-auto mb-3 text-base-content/40" />
            <p class="mb-2 font-medium">{t(m.upload_dropZone)}</p>
            <p class="text-sm text-base-content/60 mb-4">{t(m.upload_supportedFormats)}</p>
            <input
              bind:this={fileInputRef}
              type="file"
              accept="image/*"
              class="hidden"
              onchange={handleFileInputChange}
              disabled={uploading}
            />
            <button
              type="button"
              class="btn btn-primary btn-sm"
              onclick={() => fileInputRef?.click()}
              disabled={uploading}
            >
              <ImageIcon class="w-4 h-4" />
              Choose File
            </button>
          </div>
        {:else}
          <!-- Selected File Preview -->
          <div class="border-2 border-success rounded-lg p-4">
            <div class="flex items-start gap-4">
              {#if previewUrl}
                <div class="avatar">
                  <div class="w-24 h-24 rounded">
                    <img src={previewUrl} alt="Preview" />
                  </div>
                </div>
              {/if}
              <div class="flex-1 min-w-0">
                <p class="font-medium truncate mb-1">{selectedFile.name}</p>
                <p class="text-sm text-base-content/60 mb-3">
                  {selectedFile.type} • {(selectedFile.size / 1024).toFixed(0)} KB
                </p>
                <button
                  type="button"
                  class="btn btn-sm btn-ghost"
                  onclick={() => {
                    selectedFile = null;
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    previewUrl = null;
                  }}
                  disabled={uploading}
                >
                  Choose Different File
                </button>
              </div>
            </div>
          </div>
        {/if}
      </div>

      <!-- Upload Progress -->
      {#if uploading}
        <div class="mb-6">
          <div class="flex justify-between text-sm mb-2">
            <span>{t(m.upload_uploading)}</span>
            <span>{uploadProgress.toFixed(0)}%</span>
          </div>
          <progress class="progress progress-primary w-full" value={uploadProgress} max="100"
          ></progress>
        </div>
      {/if}

      <!-- Error Message -->
      {#if errorMessage}
        <div class="alert alert-error mb-6">
          <AlertCircle class="w-5 h-5" />
          <span>{errorMessage}</span>
        </div>
      {/if}

      <!-- Warning -->
      <div class="alert alert-warning mb-6">
        <AlertCircle class="w-5 h-5" />
        <div>
          <p class="font-medium">Important:</p>
          <p class="text-sm">
            This will replace the current image file. The image ID, filename, and album will remain
            the same. All existing variants will be regenerated.
          </p>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-2 justify-end">
        <button type="button" class="btn btn-ghost" onclick={handleCancel} disabled={uploading}>
          Cancel
        </button>
        <button
          type="button"
          class="btn btn-primary"
          onclick={handleReplace}
          disabled={!selectedFile || uploading}
        >
          {#if uploading}
            <span class="loading loading-spinner loading-sm"></span>
            Replacing...
          {:else}
            <Upload class="w-4 h-4" />
            Replace Image
          {/if}
        </button>
      </div>
    </div>

    <!-- Backdrop -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="modal-backdrop" onclick={handleCancel}></div>
  </div>
{/if}
