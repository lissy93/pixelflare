<script lang="ts">
  import { LoaderCircle } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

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
        {#if totalAvailable}
          {t(m.pagination_showingOf, { count: totalShown, total: totalAvailable })}
        {:else}
          {t(m.pagination_showing, { count: totalShown })}
        {/if}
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
        {t(m.common_loading)}
      {:else}
        {t(m.pagination_loadMore)}
      {/if}
    </button>
  </div>
{/if}
