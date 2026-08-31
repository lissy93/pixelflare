<script lang="ts">
  import { goto } from '$app/navigation';
  import { Upload } from '@lucide/svelte';
  import { uploadStore } from '$lib/stores/upload.svelte';

  interface Props {
    uploadedCount: number;
    totalCount: number;
    progress: number;
  }

  const { uploadedCount, totalCount, progress }: Props = $props();

  function viewProgress() {
    goto('/app/upload');
  }

  function cancelUploads() {
    uploadStore.cancelUploads();
  }
</script>

<div class="flex items-center gap-3 min-w-[320px]">
  <div class="shrink-0">
    <Upload class="w-5 h-5 text-primary animate-pulse" />
  </div>

  <div class="flex-1 min-w-0">
    <div class="flex items-center justify-between gap-2 mb-1">
      <span class="text-sm font-medium">
        Uploading {uploadedCount} of {totalCount}
      </span>
      <span class="text-xs text-base-content/70">
        {Math.round(progress)}%
      </span>
    </div>

    <div class="w-full bg-base-300 rounded-full h-1.5">
      <div
        class="bg-primary h-1.5 rounded-full transition-all duration-300"
        style="width: {progress}%"
      ></div>
    </div>

    <div class="flex items-center gap-2 mt-2">
      <button onclick={viewProgress} class="btn btn-xs btn-primary"> View progress </button>
      <button onclick={cancelUploads} class="btn btn-xs btn-ghost"> Cancel </button>
    </div>
  </div>
</div>
