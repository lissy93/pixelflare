<script lang="ts">
  import { goto } from '$app/navigation';
  import { CircleCheck, XCircle } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';

  interface Props {
    successCount: number;
    failCount: number;
    toastId: number;
  }

  const { successCount, failCount, toastId }: Props = $props();

  const hasSuccess = $derived(successCount > 0);
  const hasFailures = $derived(failCount > 0);

  function viewResults() {
    toast.dismiss(toastId);
    goto('/app/upload');
  }

  function dismiss() {
    toast.dismiss(toastId);
  }
</script>

<div class="flex items-center gap-3 min-w-[320px]">
  <div class="shrink-0">
    {#if hasFailures && !hasSuccess}
      <XCircle class="w-5 h-5 text-error" />
    {:else}
      <CircleCheck class="w-5 h-5 text-success" />
    {/if}
  </div>

  <div class="flex-1 min-w-0">
    <div class="text-sm font-medium mb-1">
      {#if hasSuccess && hasFailures}
        Upload partially complete
      {:else if hasSuccess}
        Upload complete!
      {:else}
        Upload failed
      {/if}
    </div>

    <div class="text-xs text-base-content/70 mb-2">
      {#if hasSuccess}
        {successCount || ''} file{successCount === 1 ? '' : 's'} uploaded successfully
      {/if}
      {#if hasFailures}
        {#if hasSuccess},
        {/if}
        {failCount} failed
      {/if}
    </div>

    <div class="flex items-center gap-2">
      <button onclick={viewResults} class="btn btn-xs btn-primary"> View results </button>
      <button onclick={dismiss} class="btn btn-xs btn-ghost"> Dismiss </button>
    </div>
  </div>
</div>
