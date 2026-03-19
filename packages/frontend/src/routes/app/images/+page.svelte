<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import { listImages } from '$lib/api/client';
  import { PAGINATION } from '@pixflare/config';
  import { loadMoreImages, setupInfiniteScroll } from '$lib/utils/pagination';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';

  const { data } = $props();
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let searchMode = $state(false);
  let selectedAlbum = $state('');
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
    albumsStore.fetch();
    tagsStore.fetch();

    return setupInfiniteScroll(
      () => !loadingMore && !!nextCursor && !searchMode && !prefetchTriggered,
      () => {
        prefetchTriggered = true;
        handleLoadMore();
      }
    );
  });

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;
    loadingMore = true;
    try {
      const result = await loadMoreImages(
        images,
        () => listImages({ limit: PAGINATION.DEFAULT_LIMIT, cursor: nextCursor! }),
        'ImagesPage',
        true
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

<PageMeta route="images" />

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">Images</h1>
    <a href="/app/upload" class="btn btn-primary">{t(m.upload_uploadImage)}</a>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    bind:selectedAlbum
    tags={tagsStore.tags}
    albums={albumsStore.albums}
    showAlbumFilter={true}
    showAlbumBadge={true}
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
