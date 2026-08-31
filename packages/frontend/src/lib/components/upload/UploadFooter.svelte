<script lang="ts">
  import {
    Loader2,
    Upload,
    FolderOpen,
    Plus,
    Ban,
    BrushCleaning,
    RotateCcw,
    Images,
  } from '@lucide/svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import toast from '$lib/components/ui/Toast';
  import type { FileMetadata } from '$lib/stores/upload.svelte';

  interface Props {
    uploading: boolean;
    hasUploaded: boolean;
    hasErrors: boolean;
    pendingCount: number;
    albumName?: string;
    uploadedFiles?: FileMetadata[];
    onClearCompleted: () => void;
    onRetryFailed: () => void;
    onCancel: () => void;
    onUpload: () => void;
    onViewAlbum?: () => void;
    onUploadMore?: () => void;
  }

  const {
    uploading,
    hasUploaded,
    hasErrors,
    pendingCount,
    albumName: _albumName,
    uploadedFiles = [],
    onClearCompleted,
    onRetryFailed,
    onCancel,
    onUpload,
    onViewAlbum,
    onUploadMore,
  }: Props = $props();

  // Show "complete" state when all uploads are done (no pending files)
  const isComplete = $derived(hasUploaded && pendingCount === 0 && !uploading);

  async function copyUploadedUrls() {
    const urls = uploadedFiles
      .filter((f) => f.uploaded && f.imageUrl)
      .map((f) => f.imageUrl)
      .join('\n');

    if (!urls) {
      toast.error('No uploaded images to copy');
      return;
    }

    try {
      await navigator.clipboard.writeText(urls);
      const count = urls.split('\n').length;
      toast.success(`Copied ${count} URL${count === 1 ? '' : 's'} to clipboard`);
    } catch {
      toast.error('Failed to copy URLs');
    }
  }
</script>

<div
  class="fixed bottom-0 left-0 lg:left-64 right-0 bg-base-100 border-t border-base-300 shadow-sm z-3"
>
  <div class="mx-auto max-w-[96vw] px-4 sm:px-6 lg:px-8 py-3">
    <!-- Toolbar container -->
    <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
      <!-- LEFT GROUP: Clear Completed + Copy URLs + Cancel -->
      <div class="flex flex-wrap items-center gap-2 sm:gap-3">
        {#if !isComplete}
          <button
            type="button"
            class="btn btn-md btn-soft btn-error"
            onclick={onCancel}
            disabled={uploading}
          >
            <Ban class="w-4 h-4" />
            Cancel
          </button>
        {/if}
        {#if hasUploaded}
          <button type="button" class="btn btn-md btn-soft btn-info" onclick={onClearCompleted}>
            <BrushCleaning class="w-4 h-4" />
            Clear Completed
          </button>
        {/if}
        {#if isComplete && hasUploaded}
          <button
            type="button"
            class="btn btn-md btn-square btn-soft"
            onclick={copyUploadedUrls}
            use:tooltip={{ text: 'Copy URLs', position: 'top' }}
          >
            <Images class="w-4 h-4" />
          </button>
        {/if}
      </div>

      <!-- RIGHT GROUP: Retry + Upload (or View Album + Upload More when complete) -->
      <div class="ml-auto flex flex-wrap items-center gap-2 sm:gap-3">
        {#if hasErrors && !isComplete}
          <button
            type="button"
            class="btn btn-md btn-warning"
            onclick={onRetryFailed}
            disabled={uploading}
          >
            <RotateCcw class="w-4 h-4" />
            Retry Failed
          </button>
        {/if}

        {#if isComplete}
          <!-- Complete state: View Album + Upload More (right-aligned) -->
          <button type="button" class="btn btn-md btn-primary" onclick={onViewAlbum}>
            <FolderOpen class="w-4 h-4" />
            View Album
          </button>

          <button type="button" class="btn btn-md" onclick={onUploadMore}>
            <Plus class="w-4 h-4" />
            Upload More
          </button>
        {:else}
          <!-- Uploading/Pending state: Upload (right-aligned) -->
          <button
            type="button"
            class="btn btn-md btn-primary"
            onclick={onUpload}
            disabled={uploading || pendingCount === 0}
          >
            {#if uploading}
              <Loader2 class="w-4 h-4 animate-spin" />
              Uploading...
            {:else}
              <Upload class="w-4 h-4" />
              Upload {pendingCount}
            {/if}
          </button>
        {/if}
      </div>
    </div>
  </div>
</div>
