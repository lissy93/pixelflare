<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Star } from 'lucide-svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import { listFavourites, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { PAGINATION } from '@pixflare/config';
  import { loadMoreImages, setupInfiniteScroll } from '$lib/utils/pagination';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let tags = $state<TagResource[]>([]);
  let searchMode = $state(false);
  let prefetchTriggered = $state(false);

  $effect(() => {
    images = data.images;
    nextCursor = data.nextCursor;
  });

  $effect(() => {
    void images;
    prefetchTriggered = false;
  });

  onMount(() => {
    (async () => {
      try {
        const tagsRes = await listTags();
        tags = tagsRes.data;
      } catch (err) {
        handleError(err, {
          operation: 'Load tags',
          component: 'FavouritesPage',
        });
      }
    })();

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
    {tags}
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
