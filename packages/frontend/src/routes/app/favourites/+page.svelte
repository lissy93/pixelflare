<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Star } from 'lucide-svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import { listFavourites, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import { mergeDeduped } from '$lib/utils/array-utils';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  let _loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let tags = $state<TagResource[]>([]);
  let searchMode = $state(false);

  const pageTitle = $derived.by(() => t(m.favourites_title));
  const subtitle = $derived.by(() => t(m.favourites_subtitle));
  const emptyTitle = $derived.by(() => t(m.favourites_empty));
  const emptyDescription = $derived.by(() => t(m.favourites_emptyAction));
  const _browseImages = $derived.by(() => t(m.favourites_browseImages));

  onMount(async () => {
    await Promise.all([loadFavourites(), loadTags()]);
  });

  async function loadFavourites(append = false) {
    if (append) {
      const warning = getMemoryWarning(images.length);
      if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
        toast.warn(warning);
      }

      if (images.length >= MAX_ITEMS_IN_MEMORY) {
        toast.warn(`Maximum of ${MAX_ITEMS_IN_MEMORY} favourites loaded.`);
        return;
      }

      loadingMore = true;
    } else {
      _loading = true;
      images = [];
      nextCursor = null;
    }

    try {
      const response = await listFavourites({
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: append && nextCursor ? nextCursor : undefined,
      });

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
          toast.warn(`Displaying last ${MAX_ITEMS_IN_MEMORY} favourites.`);
        }
      } else {
        images = response.data;
        nextCursor = response.next_cursor;
      }
    } catch (err) {
      handleError(err, {
        operation: 'Load favourites',
        component: 'FavouritesPage',
      });
      toast.fromError(err);
    } finally {
      _loading = false;
      loadingMore = false;
    }
  }

  function handleLoadMore() {
    loadFavourites(true);
  }

  async function loadTags() {
    try {
      const tagsRes = await listTags();
      tags = tagsRes.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load tags',
        component: 'FavouritesPage',
      });
    }
  }

  function handleDataChange(imageId?: string, isFavourited?: boolean) {
    if (imageId !== undefined && isFavourited === false) {
      images = images.filter((img) => img.id !== imageId);
    }
  }
</script>

<PageMeta route="favourites" />

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold">{pageTitle}</h1>
      <p class="text-sm opacity-70 mt-1">{subtitle}</p>
    </div>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    {tags}
    emptyStateTitle={emptyTitle}
    emptyStateDescription={emptyDescription}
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
