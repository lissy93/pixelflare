<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Star } from '@lucide/svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import { listFavourites } from '$lib/api/client';
  import { PAGINATION } from '@pixflare/config';
  import { loadMoreImages, setupInfiniteScroll } from '$lib/utils/pagination';
  import { t, m } from '$lib/utils/language';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { favouritesStore } from '$lib/stores/library-state/favourites.svelte';

  const { data } = $props();
  let images = $state(untrack(() => [...data.images]));
  let nextCursor = $state<string | null>(untrack(() => data.nextCursor ?? null));
  let loadingMore = $state(false);
  let searchMode = $state(false);
  let prefetchTriggered = $state(false);

  // Seed store with SSR data for sidebar count
  $effect(() => {
    favouritesStore.seed(data.images);
  });

  $effect(() => {
    void images;
    prefetchTriggered = false;
  });

  onMount(() => {
    tagsStore.fetch();

    return setupInfiniteScroll(
      () => !loadingMore && !!nextCursor && !searchMode && !prefetchTriggered,
      () => {
        prefetchTriggered = true;
        handleLoadMore();
      }
    );
  });

  function handleDataChange(imageId?: string, isFavourited?: boolean) {
    if (imageId !== undefined && isFavourited === false) {
      images = images.filter((img) => img.id !== imageId);
    }
  }

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;
    loadingMore = true;
    try {
      const result = await loadMoreImages(
        images,
        () => listFavourites({ limit: PAGINATION.DEFAULT_LIMIT, cursor: nextCursor! }),
        'FavouritesPage'
      );
      images = result.images;
      nextCursor = result.nextCursor;
    } catch {
      // Already handled by loadMoreImages
    } finally {
      loadingMore = false;
    }
  }
</script>

<PageMeta route="favourites" />

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold">{t(m.favourites_title)}</h1>
      <p class="text-sm opacity-70 mt-1">{t(m.favourites_subtitle)}</p>
    </div>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    tags={tagsStore.tags}
    fixedFavourites={true}
    emptyStateTitle={t(m.favourites_empty)}
    emptyStateDescription={t(m.favourites_emptyAction)}
    emptyStateIcon={Star}
    showAlbumBadge={true}
    onDataChange={handleDataChange}
  />

  {#if !searchMode && images.length > 0}
    <Pagination
      hasMore={!!nextCursor}
      loading={loadingMore}
      onLoadMore={handleLoadMore}
      totalShown={images.length}
    />
  {/if}
</div>
