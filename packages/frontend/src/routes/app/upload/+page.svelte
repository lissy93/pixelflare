<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import Dashboard from '@uppy/svelte/dashboard';
  import Uppy from '@uppy/core';
  import ThumbnailGenerator from '@uppy/thumbnail-generator';
  import { listAlbums } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import Select from '$lib/components/form/Select.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import ImageEditorModal from '$lib/components/editor/ImageEditorModal.svelte';
  import FileUploadCard from '$lib/components/upload/FileUploadCard.svelte';
  import { uploadStore } from '$lib/stores/upload.svelte';
  import { Loader2, Upload } from 'lucide-svelte';

  /**
   * Sanitize filename to be URL-safe and filesystem-friendly
   */
  function sanitizeFilename(filename: string): string {
    // Split filename and extension
    const lastDotIndex = filename.lastIndexOf('.');
    const name = lastDotIndex > 0 ? filename.slice(0, lastDotIndex) : filename;
    const ext = lastDotIndex > 0 ? filename.slice(lastDotIndex) : '';

    // Sanitize the name part
    const sanitized = name
      .trim()
      .toLowerCase()
      // Replace spaces with hyphens
      .replace(/\s+/g, '-')
      // Remove special characters except hyphens and underscores
      .replace(/[^a-z0-9_-]/g, '')
      // Remove multiple consecutive hyphens
      .replace(/-+/g, '-')
      // Remove leading/trailing hyphens
      .replace(/^-+|-+$/g, '');

    // If sanitization resulted in empty string, use a default
    const finalName = sanitized || 'image';

    // Sanitize extension (keep only alphanumeric)
    const sanitizedExt = ext.toLowerCase().replace(/[^a-z0-9.]/g, '');

    return finalName + sanitizedExt;
  }

  let uppy = $state<Uppy | null>(null);
  let albums = $state<string[]>([]);
  let selectedAlbum = $state('images');
  let bulkTags = $state<string[]>([]);
  let showMetadataEditor = $state(false);
  let editorOpen = $state(false);
  let editingFile = $state<{id: string, file: File, name: string} | null>(null);

  onMount(async () => {
    // Set album from URL parameter if provided
    const albumParam = $page.url.searchParams.get('album');
    if (albumParam) {
      selectedAlbum = albumParam;
    }

    // Load albums
    try {
      const response = await listAlbums();
      albums = response.data.map(a => a.album);
    } catch (err) {
      handleError(err, {
        operation: 'Load albums',
        component: 'UploadPage'
      });
    }

    // Initialize Uppy
    uppy = new Uppy({
      restrictions: {
        maxFileSize: 100 * 1024 * 1024, // 100MB
        allowedFileTypes: ['image/*']
      },
      autoProceed: false
    })
    .use(ThumbnailGenerator, {
      thumbnailWidth: 256,
      thumbnailHeight: 192,
      waitForThumbnailsBeforeUpload: false
    });

    // Listen for files added
    uppy.on('files-added', () => {
      const uppyFiles = uppy!.getFiles();
      uploadStore.updateFilesList(uppyFiles, sanitizeFilename);
      showMetadataEditor = uploadStore.files.length > 0;
    });

    uppy.on('file-removed', () => {
      const uppyFiles = uppy!.getFiles();
      uploadStore.updateFilesList(uppyFiles, sanitizeFilename);
      showMetadataEditor = uploadStore.files.length > 0;
    });

    // Listen for thumbnail generation
    uppy.on('thumbnail:generated', (file, preview) => {
      uploadStore.updateFilePreview(file.id, preview);
    });
  });

  onDestroy(() => {
    if (uppy && typeof uppy.close === 'function') {
      uppy.close();
    }
    uploadStore.reset();
  });

  function applyBulkTags() {
    uploadStore.applyBulkTags(bulkTags);
  }

  async function uploadFiles() {
    if (!uppy) return;

    await uploadStore.uploadFiles(
      (id: string) => uppy?.getFile(id),
      selectedAlbum,
      (successCount, failCount) => {
        if (successCount > 0) {
          toast.success(`Successfully uploaded ${successCount} image(s)`);
          setTimeout(() => {
            goto(`/app/albums/${selectedAlbum}`);
          }, 1500);
        }

        if (failCount > 0) {
          toast.error(`Failed to upload ${failCount} image(s)`);
        }
      }
    );
  }

  function retryFailed() {
    uploadStore.retryFailed();
    uploadFiles();
  }

  function clearCompleted() {
    if (!uppy) return;
    uploadStore.clearCompleted((id) => uppy?.removeFile(id));
    showMetadataEditor = uploadStore.files.length > 0;
  }

  function editImage(fileId: string) {
    if (!uppy) return;

    const uppyFile = uppy.getFile(fileId);
    if (!uppyFile || !uppyFile.data) {
      toast.error('File not found');
      return;
    }

    editingFile = {
      id: fileId,
      file: uppyFile.data as File,
      name: uppyFile.name
    };
    editorOpen = true;
  }

  async function handleImageSave(blob: Blob) {
    if (!uppy || !editingFile) return;

    try {
      const originalFile = uppy.getFile(editingFile.id);
      if (!originalFile) {
        toast.error('Original file not found');
        return;
      }

      const editedFile = new File([blob], originalFile.name, {
        type: 'image/jpeg',
        lastModified: Date.now()
      });

      uppy.removeFile(editingFile.id);

      const newFileId = uppy.addFile({
        name: originalFile.name,
        type: editedFile.type,
        data: editedFile
      });

      uploadStore.updateFile(editingFile.id, { id: newFileId });

      toast.success('Image edited successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Save edited image',
        component: 'UploadPage'
      });
    }
  }
</script>

<svelte:head>
  <title>Upload Images - PixelFlare CDN</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@uppy/core@4/dist/style.min.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@uppy/dashboard@4/dist/style.min.css" />
</svelte:head>

<style>
  /* Override Uppy Dashboard styles to match DaisyUI theme */
  :global(.uppy-Dashboard-inner) {
    background-color: oklch(var(--b2)) !important;
    border: 2px dashed oklch(var(--bc) / 0.2) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.uppy-Dashboard-AddFiles) {
    background-color: oklch(var(--b2)) !important;
    border: 2px dashed oklch(var(--bc) / 0.2) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.uppy-Dashboard-AddFiles-title) {
    color: oklch(var(--bc)) !important;
    font-weight: 600 !important;
  }

  :global(.uppy-Dashboard-note) {
    color: oklch(var(--bc) / 0.6) !important;
  }

  :global(.uppy-Dashboard-browse) {
    color: oklch(var(--p)) !important;
    font-weight: 600 !important;
  }

  :global(.uppy-Dashboard-browse:hover) {
    color: oklch(var(--pf)) !important;
  }

  /* Buttons */
  :global(.uppy-u-reset.uppy-c-btn-primary) {
    background-color: oklch(var(--p)) !important;
    color: oklch(var(--pc)) !important;
    border-radius: var(--rounded-btn, 0.5rem) !important;
    font-weight: 600 !important;
    transition: all 0.2s !important;
  }

  :global(.uppy-u-reset.uppy-c-btn-primary:hover) {
    background-color: oklch(var(--pf)) !important;
    transform: scale(1.02) !important;
  }

  :global(.uppy-u-reset.uppy-c-btn) {
    background-color: oklch(var(--b3)) !important;
    color: oklch(var(--bc)) !important;
    border-radius: var(--rounded-btn, 0.5rem) !important;
    transition: all 0.2s !important;
  }

  :global(.uppy-u-reset.uppy-c-btn:hover) {
    background-color: oklch(var(--b1)) !important;
  }

  /* File items */
  :global(.uppy-Dashboard-Item) {
    background-color: oklch(var(--b1)) !important;
    border: 1px solid oklch(var(--bc) / 0.1) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.uppy-Dashboard-Item-name) {
    color: oklch(var(--bc)) !important;
  }

  :global(.uppy-Dashboard-Item-status) {
    color: oklch(var(--bc) / 0.7) !important;
  }

  /* Progress bar */
  :global(.uppy-StatusBar) {
    background-color: oklch(var(--b2)) !important;
    border-radius: var(--rounded-box, 1rem) !important;
  }

  :global(.uppy-StatusBar-progress) {
    background-color: oklch(var(--p)) !important;
  }

  :global(.uppy-StatusBar-statusPrimary) {
    color: oklch(var(--bc)) !important;
  }

  /* Drag & Drop active state */
  :global(.uppy-Dashboard--isDraggingOver .uppy-Dashboard-AddFiles) {
    border-color: oklch(var(--p)) !important;
    background-color: oklch(var(--p) / 0.1) !important;
  }

  /* Icons */
  :global(.uppy-Dashboard-AddFiles-info svg) {
    fill: oklch(var(--bc) / 0.3) !important;
  }

  /* Remove default shadows and add DaisyUI shadows */
  :global(.uppy-Dashboard-inner) {
    width: 100% !important;
    box-shadow: none !important;
  }

  :global(.uppy-Dashboard-Item) {
    box-shadow: 0 1px 3px 0 oklch(var(--bc) / 0.1) !important;
  }

  :global(.uppy-Dashboard-poweredBy) {
    display: none !important;
  }

  /* Focus states */
  :global(.uppy-u-reset.uppy-c-btn:focus) {
    outline: 2px solid oklch(var(--p)) !important;
    outline-offset: 2px !important;
  }
</style>

<div class="max-w-6xl mx-auto space-y-6">
  <!-- Header -->
  <div>
    <h1 class="text-3xl font-bold mb-2">Upload Images</h1>
    <p class="opacity-70">Upload multiple images with drag & drop or click to browse</p>
  </div>

  <!-- Uppy Dashboard -->
  {#if uppy && !showMetadataEditor}
    <div class="card bg-base-200 shadow-lg">
      <div class="card-body p-0">
        <Dashboard
          {uppy}
          proudlyDisplayPoweredByUppy={false}
          height={450}
          note="Images up to 100MB • JPEG, PNG, WebP, AVIF, GIF, SVG, HEIC"
        />
      </div>
    </div>
  {/if}

  <!-- Metadata Editor -->
  {#if showMetadataEditor}
    <div class="space-y-6">
      <!-- Album Selection & Bulk Actions -->
      <div class="card bg-base-200 shadow-lg">
        <div class="card-body">
          <h2 class="card-title mb-4">Upload Settings</h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <!-- Album Selection -->
            <Select
              id="album"
              label="Album (applies to all images)"
              bind:value={selectedAlbum}
              required
              disabled={uploadStore.uploading}
            >
              <option value="images">images (default)</option>
              {#each albums.filter(a => a !== 'images') as album}
                <option value={album}>{album}</option>
              {/each}
            </Select>

            <!-- Bulk Tags -->
            <div>
              <TagInput
                id="bulkTags"
                label="Bulk Tags (apply to all)"
                bind:tags={bulkTags}
                disabled={uploadStore.uploading}
                hint="Add tags, then click 'Apply to All'"
              />
              <button
                type="button"
                class="btn btn-sm btn-outline mt-2"
                onclick={applyBulkTags}
                disabled={uploadStore.uploading || bulkTags.length === 0}
              >
                Apply to All Files
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Files Grid -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        {#each uploadStore.files as file (file.id)}
          <FileUploadCard
            {file}
            uploading={uploadStore.uploading}
            onEdit={() => editImage(file.id)}
          />
        {/each}
      </div>

      <!-- Actions -->
      <div class="card bg-base-200 shadow-lg">
        <div class="card-body">
          <div class="flex flex-wrap gap-4 justify-end">
            {#if uploadStore.files.some(f => f.uploaded)}
              <button
                type="button"
                class="btn btn-outline"
                onclick={clearCompleted}
                disabled={uploadStore.uploading}
              >
                Clear Completed
              </button>
            {/if}

            {#if uploadStore.files.some(f => f.error)}
              <button
                type="button"
                class="btn btn-warning"
                onclick={retryFailed}
                disabled={uploadStore.uploading}
              >
                Retry Failed
              </button>
            {/if}

            <button
              type="button"
              class="btn btn-ghost"
              onclick={() => {
                if (uppy) {
                  uploadStore.files.forEach(f => uppy?.removeFile(f.id));
                }
                uploadStore.reset();
                showMetadataEditor = false;
              }}
              disabled={uploadStore.uploading}
            >
              Cancel
            </button>

            <button
              type="button"
              class="btn btn-primary"
              onclick={uploadFiles}
              disabled={uploadStore.uploading || uploadStore.files.length === 0 || uploadStore.files.every(f => f.uploaded)}
            >
              {#if uploadStore.uploading}
                <Loader2 class="w-5 h-5 animate-spin" />
                Uploading...
              {:else}
                <Upload class="w-5 h-5" />
                Upload {uploadStore.files.filter(f => !f.uploaded).length} Image{uploadStore.files.filter(f => !f.uploaded).length !== 1 ? 's' : ''}
              {/if}
            </button>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<!-- Image Editor Modal -->
{#if editingFile}
  <ImageEditorModal
    bind:open={editorOpen}
    imageFile={editingFile.file}
    imageName={editingFile.name}
    onSave={handleImageSave}
    onClose={() => {
      editorOpen = false;
      editingFile = null;
    }}
  />
{/if}
