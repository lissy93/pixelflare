<script lang="ts">
  import { invalidate } from '$app/navigation';
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import { listImages, listAlbums, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { PAGINATION } from '@pixflare/config';
  import { loadMoreImages, setupInfiniteScroll } from '$lib/utils/pagination';
  import type { ImageResource, AlbumResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let albums = $state<AlbumResource[]>([]);
  let tags = $state<TagResource[]>([]);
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
    (async () => {
      try {
        const [albumsRes, tagsRes] = await Promise.all([listAlbums(), listTags()]);
        albums = albumsRes.data;
        tags = tagsRes.data;
      } catch (err) {
        handleError(err, {
          operation: 'Load filters',
          component: 'ImagesPage',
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

  async function handleDataChange() {
    await invalidate(() => true);
  }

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
    {tags}
    {albums}
    showAlbumFilter={true}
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
