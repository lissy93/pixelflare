<script lang="ts">
  import { LoaderCircle } from 'lucide-svelte';

  interface Props {
    hasMore: boolean;
    loading?: boolean;
    onLoadMore: () => void;
    totalShown?: number;
    totalAvailable?: number;
    compact?: boolean;
    autoLoadLimit?: number;
  }

  const {
    hasMore,
    loading = false,
    onLoadMore,
    totalShown,
    totalAvailable,
    compact = false,
    autoLoadLimit = 5,
  }: Props = $props();

  let autoLoadCount = $state(0);
  let containerRef = $state<HTMLDivElement>();

  function handleManualLoad() {
    autoLoadCount = 0;
    onLoadMore();
  }

  function handleAutoLoad() {
    if (autoLoadCount < autoLoadLimit) {
      autoLoadCount++;
      onLoadMore();
    }
  }

  $effect(() => {
    if (!containerRef || !hasMore || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !loading && autoLoadCount < autoLoadLimit) {
          handleAutoLoad();
        }
      },
      { rootMargin: '100px' }
    );

    observer.observe(containerRef);
    return () => observer.disconnect();
  });
</script>

{#if hasMore}
  <div
    bind:this={containerRef}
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
      onclick={handleManualLoad}
      disabled={loading}
    >
      {#if loading}
        <LoaderCircle class="w-5 h-5 animate-spin" />
        Loading...
      {:else}
        Load More
      {/if}
    </button>
    {#if autoLoadCount >= autoLoadLimit}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <p
        class="text-sm text-center mx-auto opacity-60 cursor-pointer hover:underline"
        onclick={handleManualLoad}
      >
        Click to load more images
      </p>
    {/if}
  </div>
{/if}
