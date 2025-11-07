<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import Uppy from '@uppy/core';
  import ThumbnailGenerator from '@uppy/thumbnail-generator';
  import { listAlbums } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import Select from '$lib/components/form/Select.svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import ImageEditorModal from '$lib/components/editor/ImageEditorModal.svelte';
  import FileUploadCard from '$lib/components/upload/FileUploadCard.svelte';
  import CustomDropzone from '$lib/components/upload/CustomDropzone.svelte';
  import ImportFromURLModal from '$lib/components/upload/ImportFromURLModal.svelte';
  import { uploadStore } from '$lib/stores/upload.svelte';
  import { Loader2, Upload, Link, Clipboard } from 'lucide-svelte';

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
  let showImportModal = $state(false);
  let fileInputRef = $state<HTMLInputElement>();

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

  // Warn user before closing tab/window if there are pending or in-progress uploads
  $effect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      // Check if uploads are in progress OR if there are files waiting to be uploaded
      const hasUnuploadedFiles = uploadStore.files.some(f => !f.uploaded);

      if (uploadStore.uploading || hasUnuploadedFiles) {
        e.preventDefault();
        // Modern browsers ignore the custom message and show their own
        // But setting returnValue is required for the dialog to appear
        e.returnValue = 'Your files are not fully uploaded yet, are you sure you want to close this tab and lose your progress?';
        return e.returnValue;
      }
    };

    // Always attach the event listener, reactively check conditions inside
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  });

  // Global paste handler for Ctrl/Cmd + V
  $effect(() => {
    window.addEventListener('paste', handleGlobalPaste);

    return () => {
      window.removeEventListener('paste', handleGlobalPaste);
    };
  });

  onDestroy(() => {
    if (uppy) {
      uppy.cancelAll();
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

  function removeFile(fileId: string) {
    if (!uppy) return;

    try {
      uppy.removeFile(fileId);
      // uploadStore will automatically update via the file-removed event listener
    } catch (err) {
      console.error('Failed to remove file:', err);
      toast.error('Failed to remove file');
    }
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

  async function handleImportFromURL(url: string, silent = false) {
    if (!uppy) return;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
      }

      const blob = await response.blob();

      if (!blob.type.startsWith('image/')) {
        throw new Error('URL does not point to an image');
      }

      // Extract filename from URL or use default
      const urlPath = new URL(url).pathname;
      const filename = urlPath.split('/').pop() || `imported-${Date.now()}.${blob.type.split('/')[1]}`;

      const file = new File([blob], filename, { type: blob.type });

      uppy.addFile({
        name: file.name,
        type: file.type,
        data: file
      });

      if (!silent) {
        toast.success('Image imported successfully');
      }
    } catch (err) {
      handleError(err, {
        operation: 'Import image from URL',
        component: 'UploadPage'
      });
      throw err; // Re-throw to let the modal handle it
    }
  }

  async function handleBulkImportFromURLs(urls: string[]) {
    if (!uppy || urls.length === 0) return;

    const MAX_BULK_IMPORT = 20;
    const validUrls = urls.slice(0, MAX_BULK_IMPORT);

    if (urls.length > MAX_BULK_IMPORT) {
      toast.warning(`Limiting import to ${MAX_BULK_IMPORT} images`);
    }

    toast.info(`Importing ${validUrls.length} image(s)...`);

    let successCount = 0;
    let failCount = 0;

    for (const url of validUrls) {
      try {
        await handleImportFromURL(url.trim(), true); // silent = true for bulk
        successCount++;
      } catch (err) {
        console.error(`Failed to import from ${url}:`, err);
        failCount++;
      }
    }

    if (successCount > 0) {
      toast.success(`Successfully imported ${successCount} image(s)`);
    }
    if (failCount > 0) {
      toast.error(`Failed to import ${failCount} image(s)`);
    }
  }

  async function handleGlobalPaste(e: ClipboardEvent) {
    if (!uppy) return;

    // Don't intercept paste if user is typing in an input/textarea
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    e.preventDefault();

    try {
      const items = e.clipboardData?.items;
      if (!items) return;

      // Check for image data first
      let hasImage = false;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          hasImage = true;
          const blob = item.getAsFile();
          if (blob) {
            const file = new File([blob], `pasted-${Date.now()}.${item.type.split('/')[1]}`, {
              type: item.type
            });
            uppy.addFile({
              name: file.name,
              type: file.type,
              data: file
            });
            toast.success('Image pasted from clipboard');
          }
        }
      }

      // If no image data, check for text (URLs)
      if (!hasImage) {
        const text = e.clipboardData?.getData('text/plain');
        if (text) {
          // Parse potential URLs from text
          const urls = parseUrls(text);

          if (urls.length === 1) {
            // Single URL - import directly
            await handleImportFromURL(urls[0]);
          } else if (urls.length > 1) {
            // Multiple URLs - bulk import
            await handleBulkImportFromURLs(urls);
          } else {
            toast.error('No valid image URLs found in clipboard');
          }
        }
      }
    } catch (err) {
      handleError(err, {
        operation: 'Paste from clipboard',
        component: 'UploadPage'
      });
    }
  }

  function parseUrls(text: string): string[] {
    // Split by common delimiters: newlines, commas, spaces
    const potentialUrls = text
      .split(/[\n,\s]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);

    const validUrls: string[] = [];

    for (const urlStr of potentialUrls) {
      try {
        const url = new URL(urlStr);
        // Only accept http/https protocols
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          validUrls.push(urlStr);
        }
      } catch {
        // Not a valid URL, skip it
        continue;
      }
    }

    return validUrls;
  }

  function handleFileSelect(e: Event) {
    if (!uppy) return;

    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        try {
          uppy.addFile({
            name: file.name,
            type: file.type,
            data: file
          });
        } catch (err) {
          console.error('Failed to add file:', err);
        }
      }
    });

    // Reset input
    target.value = '';
  }
</script>

<svelte:head>
  <title>Upload Images - PixelFlare CDN</title>
</svelte:head>

<input
  type="file"
  bind:this={fileInputRef}
  onchange={handleFileSelect}
  accept="image/*"
  multiple
  class="hidden"
/>

<div class="max-w-6xl mx-auto space-y-6">
  <!-- Header -->
  <div>
    <h1 class="text-3xl font-bold mb-2">Upload Images</h1>
    <p class="opacity-70">
      Upload multiple images with drag & drop, paste image files or URLs to images
    </p>
  </div>

  <!-- Custom Dropzone -->
  {#if uppy && !showMetadataEditor}
    <CustomDropzone
      {uppy}
      onImportFromURL={() => showImportModal = true}
      onActualImportFromURL={handleImportFromURL}
      onActualBulkImport={handleBulkImportFromURLs}
    />
  {/if}

  <!-- Files Display: Different layouts for single vs multiple files -->
  {#if showMetadataEditor}
    {@const isSingleFile = uploadStore.files.length === 1}

    <div class="space-y-4 mb-12">
      {#if isSingleFile}
        <!-- Single File Layout: Horizontal card + full dropzone -->
        {#each uploadStore.files as file (file.id)}
          <FileUploadCard
            {file}
            uploading={uploadStore.uploading}
            onEdit={() => editImage(file.id)}
            onRemove={() => removeFile(file.id)}
            horizontal
          />
        {/each}

        <!-- Full Dropzone for adding more -->
        {#if uppy}
          <CustomDropzone
            {uppy}
            lessPadding
            onImportFromURL={() => showImportModal = true}
            onActualImportFromURL={handleImportFromURL}
            onActualBulkImport={handleBulkImportFromURLs}
          />
        {/if}
      {:else}
        <!-- Multiple Files Layout: Grid + bulk settings -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-auto">
          {#each uploadStore.files as file (file.id)}
            <FileUploadCard
              {file}
              uploading={uploadStore.uploading}
              onEdit={() => editImage(file.id)}
              onRemove={() => removeFile(file.id)}
            />
          {/each}
        </div>

        <!-- Combined Settings & Add More Files Row -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          <!-- Upload Settings -->
          <div class="card bg-base-200 shadow-sm lg:col-span-2">
            <div class="card-body p-4">
            <h2 class="text-lg font-semibold mb-3">Upload Settings</h2>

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
                {#each albums.filter(a => a !== 'images') as album (album)}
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

        <!-- Add More Files -->
        {#if uppy}
          <div class="card bg-base-200 shadow-sm">
            <div class="card-body p-4">
              <h2 class="text-lg font-semibold mb-3">Add More</h2>
              <CustomDropzone
                {uppy}
                miniView
                onImportFromURL={() => showImportModal = true}
                onActualImportFromURL={handleImportFromURL}
                onActualBulkImport={handleBulkImportFromURLs}
              />
            </div>
          </div>
        {/if}
        </div>
      {/if}
    </div>

    <!-- Sticky Actions Footer -->
      <div class="fixed bottom-0 left-0 right-0 bg-base-100 border-t border-base-300 shadow-sm z-3">
        <div class="max-w-[96vw] mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div class="flex flex-wrap gap-2 sm:gap-3 justify-between items-center">
            <div class="flex flex-wrap gap-2">
              {#if uploadStore.files.some(f => f.uploaded)}
                <button
                  type="button"
                  class="btn btn-md btn-outline"
                  onclick={clearCompleted}
                  disabled={uploadStore.uploading}
                >
                  Clear Completed
                </button>
              {/if}

              {#if uploadStore.files.some(f => f.error)}
                <button
                  type="button"
                  class="btn btn-md btn-warning"
                  onclick={retryFailed}
                  disabled={uploadStore.uploading}
                >
                  Retry Failed
                </button>
              {/if}
            </div>

            <div class="flex gap-2 w-full md:w-[calc(100%-256px)] justify-between">
              <button
                type="button"
                class="btn btn-md"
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
                class="btn btn-md btn-primary"
                onclick={uploadFiles}
                disabled={uploadStore.uploading || uploadStore.files.length === 0 || uploadStore.files.every(f => f.uploaded)}
              >
                {#if uploadStore.uploading}
                  <Loader2 class="w-4 h-4 animate-spin" />
                  Uploading...
                {:else}
                  <Upload class="w-4 h-4" />
                  Upload {uploadStore.files.filter(f => !f.uploaded).length}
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

<!-- Import from URL Modal -->
<ImportFromURLModal
  bind:isOpen={showImportModal}
  onImport={handleImportFromURL}
  onBulkImport={handleBulkImportFromURLs}
  onCancel={() => showImportModal = false}
/>
