<script lang="ts">
  import { onMount } from 'svelte';
  import { Star } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { listFavourites, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  let loading = $state(true);
  let loadingMore = $state(false);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let tags = $state<TagResource[]>([]);

  const pageTitle = $derived.by(() => t(m.favourites_title));
  const subtitle = $derived.by(() => t(m.favourites_subtitle));
  const emptyTitle = $derived.by(() => t(m.favourites_empty));
  const emptyDescription = $derived.by(() => t(m.favourites_emptyAction));
  const browseImages = $derived.by(() => t(m.favourites_browseImages));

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
      loading = true;
      images = [];
      nextCursor = null;
    }

    try {
      const response = await listFavourites({
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: append && nextCursor ? nextCursor : undefined,
      });

      if (append) {
        const newImages = [...images, ...response.data];
        const { items: limitedImages, limitReached } = enforceMemoryLimit(newImages, MAX_ITEMS_IN_MEMORY, false);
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
      loading = false;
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

  // Create a performant tags map for O(1) color lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  async function handleDataChange() {
    await loadFavourites();
  }
</script>

<svelte:head>
  <title>{pageTitle} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold">{pageTitle}</h1>
      <p class="text-sm opacity-70 mt-1">{subtitle}</p>
    </div>
  </div>

  <!-- Images Grid or Empty State -->
  {#if !loading && images.length === 0}
    <EmptyState
      icon={Star}
      title={emptyTitle}
      description={emptyDescription}
      actionText={browseImages}
      actionHref="/app/images"
    />
  {:else}
    <ImageGrid {images} {loading} {tagsMap} showAlbumBadge={true} onDataChange={handleDataChange} />

    <!-- Pagination -->
    <Pagination
      hasMore={!!nextCursor}
      loading={loadingMore}
      onLoadMore={handleLoadMore}
      totalShown={images.length}
    />
  {/if}
</div>
