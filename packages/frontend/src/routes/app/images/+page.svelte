<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { listImages, listAlbums, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import { mergeDeduped } from '$lib/utils/array-utils';
  import type { ImageResource, AlbumResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  let loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let albums = $state<AlbumResource[]>([]);
  let tags = $state<TagResource[]>([]);
  let searchMode = $state(false);
  let selectedAlbum = $state('');

  onMount(async () => {
    await Promise.all([loadImages(), loadFilters()]);
  });

  async function loadImages(append = false) {
    if (append) {
      const warning = getMemoryWarning(images.length);
      if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
        toast.warn(warning);
      }

      if (images.length >= MAX_ITEMS_IN_MEMORY) {
        toast.warn(
          `Maximum of ${MAX_ITEMS_IN_MEMORY} images loaded. Use filters to narrow results.`
        );
        return;
      }

      loadingMore = true;
    } else {
      loading = true;
      images = [];
      nextCursor = null;
    }

    try {
      const params: Record<string, string | number> = { limit: PAGINATION.DEFAULT_LIMIT };
      if (selectedAlbum) params.album = selectedAlbum;
      if (append && nextCursor) params.cursor = nextCursor;

      const response = await listImages(params);

      if (append) {
        // Safely merge images, filtering out any duplicates
        const merged = mergeDeduped(images, response.data, (img) => img.id);
        const { items: limitedImages, limitReached } = enforceMemoryLimit(
          merged,
          MAX_ITEMS_IN_MEMORY,
          false
        );
        images = limitedImages;
        nextCursor = limitReached ? null : response.next_cursor;

        if (limitReached) {
          toast.warn(
            `Displaying last ${MAX_ITEMS_IN_MEMORY} images. Use filters to narrow results.`
          );
        }
      } else {
        images = response.data;
        nextCursor = response.next_cursor;
      }
    } catch (err) {
      handleError(err, { operation: 'Load images', component: 'ImagesPage' });
      toast.fromError(err);
    } finally {
      loading = false;
      loadingMore = false;
    }
  }

  function handleLoadMore() {
    loadImages(true);
  }

  function handleDataChange() {
    loadImages(false);
  }

  async function loadFilters() {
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
  }
</script>

<PageMeta route="images" />

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">Images</h1>
    <a href="/app/upload" class="btn btn-primary">{t(m.upload_uploadImage)}</a>
  </div>

  {#if loading && images.length === 0}
    <EmptyState loading={true} title={t(m.images_loadingImages)} variant="info" />
  {:else}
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

    {#if !searchMode}
      <Pagination
        hasMore={!!nextCursor}
        loading={loadingMore}
        onLoadMore={handleLoadMore}
        totalShown={images.length}
      />
    {/if}
  {/if}
</div>
