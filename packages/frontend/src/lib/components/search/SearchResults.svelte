<script lang="ts">
  import type { ImageResource } from '$shared/types';
  import { Image as ImageIcon } from '@lucide/svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { searchStore } from '$lib/stores/search.svelte';
  import { t, m } from '$lib/utils/language';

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
  <EmptyState
    icon={ImageIcon}
    title={emptyTitle}
    description={emptyDescription()}
    fullWidth={true}
    showCard={true}
  />
{:else}
  <ImageGrid
    images={results}
    {loading}
    showAlbumBadge={true}
    emptyTitle={t(m.search_startSearching)}
    emptyDescription="Search for images by filename, description, tags, and more"
    emptyActionText="View All Images"
    emptyActionHref="/app/images"
    {tagsMap}
  />
{/if}
