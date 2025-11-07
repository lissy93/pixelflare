<script lang="ts">
  import { Loader2, Upload, FolderOpen, Plus, Ban, BrushCleaning, RotateCcw } from 'lucide-svelte';

  interface Props {
    uploading: boolean;
    hasUploaded: boolean;
    hasErrors: boolean;
    pendingCount: number;
    albumName?: string;
    onClearCompleted: () => void;
    onRetryFailed: () => void;
    onCancel: () => void;
    onUpload: () => void;
    onViewAlbum?: () => void;
    onUploadMore?: () => void;
  }

  let {
    uploading,
    hasUploaded,
    hasErrors,
    pendingCount,
    albumName,
    onClearCompleted,
    onRetryFailed,
    onCancel,
    onUpload,
    onViewAlbum,
    onUploadMore
  }: Props = $props();

  // Show "complete" state when all uploads are done (no pending files)
  const isComplete = $derived(hasUploaded && pendingCount === 0 && !uploading);
</script>

<div class="fixed bottom-0 left-0 lg:left-64 right-0 bg-base-100 border-t border-base-300 shadow-sm z-3">
  <div class="mx-auto max-w-[96vw] px-4 sm:px-6 lg:px-8 py-3">
    <!-- Toolbar container -->
    <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
      <!-- LEFT GROUP: Clear Completed + Cancel -->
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
          <button
            type="button"
            class="btn btn-md btn-soft btn-info"
            onclick={onClearCompleted}
          >
            <BrushCleaning class="w-4 h-4" />
            Clear Completed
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
          <button
            type="button"
            class="btn btn-md btn-primary"
            onclick={onViewAlbum}
          >
            <FolderOpen class="w-4 h-4" />
            View Album
          </button>

          <button
            type="button"
            class="btn btn-md"
            onclick={onUploadMore}
          >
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
