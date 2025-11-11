<script lang="ts">
  import type { ImageResource } from '$shared/types';
  import { Image as ImageIcon } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import { tagsStore } from '$lib/stores/tags.svelte';
  import { searchStore } from '$lib/stores/search.svelte';

  interface Props {
    results: ImageResource[];
    query: string;
    loading?: boolean;
  }

  const { results, query, loading = false }: Props = $props();

  // Build tags map for ImageGrid
  const tagsMap = $derived(new Map(tagsStore.tags.map((t) => [t.tag, t])));

  // Check if any filters are active
  const hasFilters = $derived(
    !!(
      searchStore.filters.album ||
      (searchStore.filters.tags && searchStore.filters.tags.length > 0) ||
      searchStore.filters.dateFrom ||
      searchStore.filters.dateTo
    )
  );

  // Custom empty state messages based on search context
  const emptyTitle = $derived(query ? 'No results found' : 'No images found');

  const emptyDescription = $derived(() => {
    if (query && hasFilters) {
      return `No images match "${query}" with the current filters. Try removing some filters to see more results.`;
    } else if (query) {
      return `No images match "${query}"`;
    } else if (hasFilters) {
      return 'No images found with the current filters. Try removing some filters to see more results.';
    }
    return 'No images found';
  });
</script>

{#if !loading && results.length === 0 && (query || hasFilters)}
  <!-- Custom empty state with filter notice -->
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body text-center">
      <ImageIcon class="w-16 h-16 mx-auto opacity-30" />
      <h3 class="text-xl font-semibold mt-4">{emptyTitle}</h3>
      <p class="opacity-70 max-w-md mx-auto">
        {emptyDescription()}
      </p>
    </div>
  </div>
{:else}
  <ImageGrid
    images={results}
    {loading}
    showAlbumBadge={true}
    emptyTitle="Start searching"
    emptyDescription="Search for images by filename, description, tags, and more"
    emptyActionText="View All Images"
    emptyActionHref="/app/images"
    {tagsMap}
  />
{/if}
