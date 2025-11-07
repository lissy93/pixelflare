<script lang="ts">
  import { Loader2, Upload } from 'lucide-svelte';

  interface Props {
    uploading: boolean;
    hasUploaded: boolean;
    hasErrors: boolean;
    pendingCount: number;
    onClearCompleted: () => void;
    onRetryFailed: () => void;
    onCancel: () => void;
    onUpload: () => void;
  }

  let {
    uploading,
    hasUploaded,
    hasErrors,
    pendingCount,
    onClearCompleted,
    onRetryFailed,
    onCancel,
    onUpload
  }: Props = $props();
</script>

<div class="fixed bottom-0 left-0 right-0 bg-base-100 border-t border-base-300 shadow-sm z-3">
  <div class="max-w-[96vw] mx-auto px-4 sm:px-6 lg:px-8 py-3">
    <div class="flex flex-wrap gap-2 sm:gap-3 justify-between items-center">
      <div class="flex flex-wrap gap-2">
        {#if hasUploaded}
          <button
            type="button"
            class="btn btn-md btn-outline"
            onclick={onClearCompleted}
            disabled={uploading}
          >
            Clear Completed
          </button>
        {/if}

        {#if hasErrors}
          <button
            type="button"
            class="btn btn-md btn-warning"
            onclick={onRetryFailed}
            disabled={uploading}
          >
            Retry Failed
          </button>
        {/if}
      </div>

      <div class="flex gap-2 w-full md:w-[calc(100%-256px)] justify-between">
        <button
          type="button"
          class="btn btn-md"
          onclick={onCancel}
          disabled={uploading}
        >
          Cancel
        </button>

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
      </div>
    </div>
  </div>
</div>
