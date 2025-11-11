<script lang="ts">
  import { LoaderCircle } from 'lucide-svelte';

  interface Props {
    hasMore: boolean;
    loading?: boolean;
    onLoadMore: () => void;
    totalShown?: number;
    totalAvailable?: number;
    compact?: boolean;
  }

  const {
    hasMore,
    loading = false,
    onLoadMore,
    totalShown,
    totalAvailable,
    compact = false,
  }: Props = $props();
</script>

{#if hasMore}
  <div
    class="flex flex-col items-center gap-4 justify-center"
    class:mt-4={compact}
    class:mt-8={!compact}
  >
    {#if totalShown}
      <p class="text-sm opacity-70">
        Showing {totalShown}
        {totalAvailable ? 'of ' + totalAvailable : ''} images
      </p>
    {/if}
    <button
      class="flex btn btn-primary gap-2"
      class:btn-lg={!compact}
      class:btn-md={compact}
      onclick={onLoadMore}
      disabled={loading}
    >
      {#if loading}
        <LoaderCircle class="w-5 h-5 animate-spin" />
        Loading...
      {:else}
        Load More
      {/if}
    </button>
  </div>
{/if}
