<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { Loader2, Upload } from 'lucide-svelte';
  import { listAlbums } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import ImageEditorModal from '$lib/components/editor/ImageEditorModal.svelte';
  import FileUploadCard from '$lib/components/upload/FileUploadCard.svelte';
  import CustomDropzone from '$lib/components/upload/CustomDropzone.svelte';
  import ImportFromURLModal from '$lib/components/upload/ImportFromURLModal.svelte';
  import UploadSettings from '$lib/components/upload/UploadSettings.svelte';
  import UploadFooter from '$lib/components/upload/UploadFooter.svelte';
  import UploadProgressList from '$lib/components/upload/UploadProgressList.svelte';
  import { uploadStore } from '$lib/stores/upload.svelte';
  import { uppyStore } from '$lib/stores/uppy.svelte';
  import { tagsStore } from '$lib/stores/tags.svelte';
  import {
    sanitizeFilename,
    createUppy,
    addImageFile,
    onWindow,
    importImageFromURL,
    importManyImages,
    handleImagePaste,
  } from '$lib/utils/uploadHelpers';
  import { useUploadBulkSettings } from '$lib/utils/uploadBulkSettings.svelte';
  import { parseUploadDefaults, applyUploadDefaults } from '$lib/utils/uploadDefaults';
  import { getUploadDefaults } from '$lib/utils/userSettings';
  import { t, m } from '$lib/utils/language';

  // State - use global uppy instance
  const uppy = $derived(uppyStore.instance);
  let albums = $state<string[]>([]);
  let selectedAlbum = $state('images');
  let editingFile = $state<{ id: string; file: File; name: string } | null>(null);
  let showImportModal = $state(false);
  let fileInputRef = $state<HTMLInputElement>();
  let fallbackInputRef = $state<HTMLInputElement>();
  let dropzoneError = $state(false);
  let errorHandler: ((event: ErrorEvent) => void) | null = null;

  // Bulk settings from composable - returns reactive state object
  const bulkSettings = useUploadBulkSettings(uploadStore);

  // Derived UI flags
  const isSingleFile = $derived(uploadStore.files.length === 1);
  const hasAnyFiles = $derived(uploadStore.files.length > 0);
  const hasUploaded = $derived(uploadStore.files.some((f) => f.uploaded));
  const hasErrors = $derived(uploadStore.files.some((f) => f.error));
  const pendingCount = $derived(uploadStore.files.filter((f) => !f.uploaded).length);

  // Dropzone handlers (reused across multiple CustomDropzone instances)
  const dropzoneHandlers = {
    onImportFromURL: () => (showImportModal = true),
    onActualImportFromURL: async (url: string) => {
      if (uppy) await importImageFromURL(uppy, url);
    },
    onActualBulkImport: async (urls: string[]) => {
      if (uppy) await importManyImages(uppy, urls);
    },
  };

  onMount(async () => {
    // Global error handler for critical component failures
    errorHandler = (event: ErrorEvent) => {
      if (
        event.message?.includes('getLocale') ||
        event.message?.includes('paraglide') ||
        event.message?.includes('i18n')
      ) {
        dropzoneError = true;
        console.error('Upload component failed to load:', event.error);
      }
    };
    window.addEventListener('error', errorHandler);

    // Load saved defaults from localStorage first
    const savedDefaults = getUploadDefaults();

    // Apply saved defaults to state
    if (savedDefaults.album) selectedAlbum = savedDefaults.album;
    if (savedDefaults.license) bulkSettings.bulkLicense = savedDefaults.license;
    bulkSettings.bulkVisibility = savedDefaults.visibility;
    if (savedDefaults.expiration) bulkSettings.bulkExpiration = savedDefaults.expiration;
    bulkSettings.bulkStripMetadata = savedDefaults.stripMetadata;
    bulkSettings.bulkPreserveExtension = savedDefaults.preserveExtension;

    // Parse and apply URL defaults (can override saved defaults)
    const urlDefaults = parseUploadDefaults($page);
    const applied = applyUploadDefaults(urlDefaults, {
      selectedAlbum,
      bulkTags: bulkSettings.bulkTags,
      bulkLicense: bulkSettings.bulkLicense,
      bulkNsfw: bulkSettings.bulkNsfw,
      bulkVisibility: bulkSettings.bulkVisibility,
      bulkExpiration: bulkSettings.bulkExpiration,
      bulkStripMetadata: bulkSettings.bulkStripMetadata,
      bulkPreserveExtension: bulkSettings.bulkPreserveExtension,
    });

    // Apply URL defaults to state (overriding saved defaults if present in URL)
    selectedAlbum = applied.selectedAlbum;
    bulkSettings.bulkTags = applied.bulkTags;
    bulkSettings.bulkLicense = applied.bulkLicense;
    bulkSettings.bulkNsfw = applied.bulkNsfw;
    bulkSettings.bulkVisibility = applied.bulkVisibility;
    bulkSettings.bulkExpiration = applied.bulkExpiration;
    bulkSettings.bulkStripMetadata = applied.bulkStripMetadata;
    bulkSettings.bulkPreserveExtension = applied.bulkPreserveExtension;

    // Add microtask delay to ensure Svelte reactivity has processed bulkSettings updates
    // This prevents the race condition where Uppy's getBulkDefaults callback captures
    // old default values instead of user preferences
    await new Promise((resolve) => setTimeout(resolve, 0));

    // Create or update Uppy instance with correct defaults
    if (!uppyStore.instance) {
      // Create new Uppy instance with getBulkDefaults callback that now captures
      // the correctly updated bulkSettings values
      const newUppy = createUppy(uploadStore, sanitizeFilename, () => ({
        tags: bulkSettings.bulkTags,
        nsfw: bulkSettings.bulkNsfw,
        license: bulkSettings.bulkLicense,
        visibility: bulkSettings.bulkVisibility,
        expiration: bulkSettings.bulkExpiration,
        stripMetadata: bulkSettings.bulkStripMetadata,
        preserveExtension: bulkSettings.bulkPreserveExtension,
      }));

      uppyStore.setInstance(newUppy);
    } else {
      // Uppy instance already exists - sync from Uppy's state
      // This handles cases where user added files then navigated away and back
      const uppyFiles = uppyStore.instance.getFiles();
      if (uppyFiles.length > 0) {
        // Sync Uppy files to uploadStore and reapply user defaults
        uploadStore.updateFilesList(uppyFiles, sanitizeFilename, {
          tags: bulkSettings.bulkTags,
          nsfw: bulkSettings.bulkNsfw,
          license: bulkSettings.bulkLicense,
          visibility: bulkSettings.bulkVisibility,
          expiration: bulkSettings.bulkExpiration,
          stripMetadata: bulkSettings.bulkStripMetadata,
          preserveExtension: bulkSettings.bulkPreserveExtension,
        });
      }
    }

    // Fetch albums and tags after Uppy is properly set up
    try {
      const response = await listAlbums();
      albums = response.data.map((a) => a.album);
    } catch (err) {
      handleError(err, { operation: 'Load albums', component: 'UploadPage' });
    }

    // Fetch tags for autocomplete (silently fails if error)
    tagsStore.fetch();
  });

  // Consolidated event listeners
  $effect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const hasUnuploadedFiles = uploadStore.files.some((f) => !f.uploaded);
      if (uploadStore.uploading || hasUnuploadedFiles) {
        e.preventDefault();
        e.returnValue =
          'Your files are not fully uploaded yet, are you sure you want to close this tab and lose your progress?';
        return e.returnValue;
      }
    };

    const off1 = onWindow('beforeunload', handleBeforeUnload);
    const off2 = onWindow('paste', (e) => handleImagePaste(e, uppy));
    return () => {
      off1();
      off2();
    };
  });

  onDestroy(() => {
    // Remove global error handler
    if (errorHandler) {
      window.removeEventListener('error', errorHandler);
    }

    // Clear files when navigating away IF all uploads are complete
    // This prevents showing completed uploads when user returns to page
    if (!uppy || uploadStore.files.length === 0) return;

    const allComplete = uploadStore.files.every((f) => f.uploaded || f.error);
    const hasCompleted = uploadStore.files.some((f) => f.uploaded);

    // Only clear if all files are done (uploaded or errored) and at least one succeeded
    if (allComplete && hasCompleted) {
      clearAll();
    }
  });

  // Helpers
  function clearAll() {
    if (!uppy) return;

    // Don't clear files while upload is in progress
    if (uploadStore.uploading) {
      toast.warning('Cannot clear files while upload is in progress');
      return;
    }

    // Get current Uppy files BEFORE resetting store to avoid desync
    const currentFiles = uppy.getFiles();
    // Clear Uppy instance first
    currentFiles.forEach((f) => uppy?.removeFile(f.id));
    // Then clear uploadStore
    uploadStore.reset();
  }

  function viewAlbum() {
    goto(`/app/images?album=${selectedAlbum}`);
  }

  function uploadMore() {
    clearAll();
  }

  function afterUpload(successCount: number, failCount: number) {
    if (successCount) {
      toast.success(`Successfully uploaded ${successCount} image(s)`);

      // For single successful upload, redirect to image details page
      if (isSingleFile && successCount === 1) {
        const uploadedFile = uploadStore.files[0];
        if (uploadedFile?.album && uploadedFile?.filename) {
          setTimeout(
            () => goto(`/app/albums/${uploadedFile.album}/${uploadedFile.filename}`),
            1500
          );
          return;
        }
      }

      // For bulk uploads, stay on page to show results
    }
    if (failCount) toast.error(`Failed to upload ${failCount} image(s)`);
  }

  async function uploadFiles() {
    if (!uppy) return;
    await uploadStore.uploadFiles((id: string) => uppy?.getFile(id), selectedAlbum, afterUpload);
  }

  function retryFailed() {
    uploadStore.retryFailed();
    uploadFiles();
  }

  function clearCompleted() {
    if (!uppy) return;
    uploadStore.clearCompleted((id) => uppy?.removeFile(id));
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
      name: uppyFile.name,
    };
  }

  function removeFile(fileId: string) {
    if (!uppy) return;
    try {
      uppy.removeFile(fileId);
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
        lastModified: Date.now(),
      });

      uppy.removeFile(editingFile.id);
      const newFileId = uppy.addFile({
        name: originalFile.name,
        type: editedFile.type,
        data: editedFile,
      });

      uploadStore.updateFile(editingFile.id, { id: newFileId });
      toast.success('Image edited successfully');
    } catch (err) {
      handleError(err, {
        operation: 'Save edited image',
        component: 'UploadPage',
      });
    }
  }

  function handleFileSelect(e: Event) {
    if (!uppy) return;
    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        try {
          addImageFile(uppy!, file);
        } catch (err) {
          console.error('Failed to add file:', err);
        }
      }
    });

    target.value = '';
  }

  function handleFallbackSelect(e: Event) {
    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    if (!uppy) {
      alert('Upload system is initializing. Please try again in a moment.');
      return;
    }

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        try {
          addImageFile(uppy, file);
        } catch (err) {
          console.error('Failed to add file:', err);
          alert(`Failed to add ${file.name}`);
        }
      }
    });

    target.value = '';
  }
</script>

<PageMeta route="upload" />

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
  <div class="flex items-center justify-between gap-4">
    <div>
      <h1 class="text-3xl font-bold mb-2">{t(m.upload_title)}</h1>
      <p class="opacity-70">
        {t(m.upload_description)}
      </p>
    </div>

    {#if hasAnyFiles}
      <button
        type="button"
        class="btn btn-primary flex-shrink-0 hidden md:flex"
        onclick={uploadFiles}
        disabled={uploadStore.uploading || pendingCount === 0}
      >
        {#if uploadStore.uploading}
          <Loader2 class="w-4 h-4 animate-spin" />
          {t(m.upload_uploading)}
        {:else}
          <Upload class="w-4 h-4" />
          {t(m.upload_uploadCount, { count: pendingCount })}
        {/if}
      </button>
    {/if}
  </div>

  <!-- Initial Dropzone -->
  {#if uppy && !hasAnyFiles}
    {#if !dropzoneError}
      <CustomDropzone {uppy} {...dropzoneHandlers} />
    {:else}
      <div class="card bg-error/10 border-2 border-error/20">
        <div class="card-body text-center p-8">
          <h3 class="text-xl font-semibold mb-4">{t(m.upload_errorTitle)}</h3>
          <p class="opacity-70 mb-6">
            {t(m.upload_errorDescription)}
          </p>
          <input
            bind:this={fallbackInputRef}
            onchange={handleFallbackSelect}
            type="file"
            accept="image/*,.zip"
            multiple
            class="file-input file-input-bordered file-input-primary w-full max-w-md mx-auto"
          />
        </div>
      </div>
    {/if}
  {/if}

  <!-- Files Display: Different layouts for single vs multiple files -->
  {#if hasAnyFiles}
    <div class="space-y-4 mb-12">
      {#if uploadStore.uploading || hasUploaded}
        <!-- Upload Progress/Results List -->
        <UploadProgressList files={uploadStore.files} />
      {:else if isSingleFile}
        <!-- Single File Layout: Horizontal card + full dropzone -->
        {#each uploadStore.files as file, i (file.id)}
          <FileUploadCard
            bind:file={uploadStore.files[i]}
            uploading={uploadStore.uploading}
            onEdit={() => editImage(file.id)}
            onRemove={() => removeFile(file.id)}
            bulkTags={bulkSettings.bulkTags}
            suggestedTags={tagsStore.tagStrings}
            bind:albums
            bind:selectedAlbum
            horizontal
          />
        {/each}

        <!-- Full Dropzone for adding more -->
        {#if uppy}
          {#if !dropzoneError}
            <CustomDropzone {uppy} lessPadding {...dropzoneHandlers} />
          {:else}
            <div class="card bg-base-200">
              <div class="card-body p-6 text-center">
                <p class="opacity-70 mb-4 text-sm">{t(m.upload_errorAddMore)}</p>
                <input
                  onchange={handleFallbackSelect}
                  type="file"
                  accept="image/*,.zip"
                  multiple
                  class="file-input file-input-bordered w-full"
                />
              </div>
            </div>
          {/if}
        {/if}
      {:else}
        <!-- Multiple Files Layout: Grid + bulk settings -->
        <div
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 auto-rows-auto"
        >
          {#each uploadStore.files as file, i (file.id)}
            <FileUploadCard
              bind:file={uploadStore.files[i]}
              uploading={uploadStore.uploading}
              onEdit={() => editImage(file.id)}
              onRemove={() => removeFile(file.id)}
              bulkTags={bulkSettings.bulkTags}
              suggestedTags={tagsStore.tagStrings}
            />
          {/each}
        </div>

        <!-- Combined Settings & Add More Files Row -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
          <UploadSettings
            bind:albums
            bind:selectedAlbum
            bind:bulkTags={bulkSettings.bulkTags}
            bind:nsfw={bulkSettings.bulkNsfw}
            bind:license={bulkSettings.bulkLicense}
            bind:visibility={bulkSettings.bulkVisibility}
            bind:expiration={bulkSettings.bulkExpiration}
            bind:stripMetadata={bulkSettings.bulkStripMetadata}
            bind:preserveExtension={bulkSettings.bulkPreserveExtension}
            bind:encrypt={bulkSettings.bulkEncrypt}
            uploading={uploadStore.uploading}
            suggestedTags={tagsStore.tagStrings}
          />

          <!-- Add More Files -->
          {#if uppy}
            <div class="card bg-base-200 shadow-sm">
              <div class="card-body p-4">
                <h2 class="text-lg font-semibold mb-3">{t(m.upload_addMore)}</h2>
                {#if !dropzoneError}
                  <CustomDropzone {uppy} miniView {...dropzoneHandlers} />
                {:else}
                  <input
                    onchange={handleFallbackSelect}
                    type="file"
                    accept="image/*,.zip"
                    multiple
                    class="file-input file-input-bordered file-input-sm w-full"
                  />
                {/if}
              </div>
            </div>
          {/if}
        </div>
      {/if}
    </div>

    <!-- Sticky Actions Footer -->
    <UploadFooter
      uploading={uploadStore.uploading}
      {hasUploaded}
      {hasErrors}
      {pendingCount}
      albumName={selectedAlbum}
      onClearCompleted={clearCompleted}
      onRetryFailed={retryFailed}
      onCancel={clearAll}
      onUpload={uploadFiles}
      onViewAlbum={viewAlbum}
      onUploadMore={uploadMore}
    />
  {/if}
</div>

<!-- Image Editor Modal -->
{#if editingFile}
  <ImageEditorModal
    open={true}
    imageFile={editingFile.file}
    imageName={editingFile.name}
    onSave={handleImageSave}
    onClose={() => (editingFile = null)}
  />
{/if}

<!-- Import from URL Modal -->
<ImportFromURLModal
  bind:isOpen={showImportModal}
  onImport={dropzoneHandlers.onActualImportFromURL}
  onBulkImport={dropzoneHandlers.onActualBulkImport}
  onCancel={() => (showImportModal = false)}
/>
