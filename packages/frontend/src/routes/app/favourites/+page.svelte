<script lang="ts">
  import { onMount } from 'svelte';
  import { Star } from 'lucide-svelte';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { listFavourites, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource, TagResource } from '$shared/types';

  let loading = $state(true);
  let images = $state<ImageResource[]>([]);
  let tags = $state<TagResource[]>([]);

  onMount(async () => {
    await Promise.all([loadFavourites(), loadTags()]);
  });

  async function loadFavourites() {
    loading = true;
    try {
      const response = await listFavourites();
      images = response.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load favourites',
        component: 'FavouritesPage'
      });
      toast.fromError(err);
    } finally {
      loading = false;
    }
  }

  async function loadTags() {
    try {
      const tagsRes = await listTags();
      tags = tagsRes.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load tags',
        component: 'FavouritesPage'
      });
    }
  }

  // Create a performant tags map for O(1) color lookups
  let tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });
</script>

<svelte:head>
  <title>Favourites - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold">Favourites</h1>
      <p class="text-sm opacity-70 mt-1">Your favourited images</p>
    </div>
  </div>

  <!-- Images Grid or Empty State -->
  {#if !loading && images.length === 0}
    <EmptyState
      icon={Star}
      title="No favourites yet"
      description="Star images to add them to your favourites"
      actionText="Browse Images"
      actionHref="/app/images"
    />
  {:else}
    <ImageGrid {images} {loading} {tagsMap} />
  {/if}
</div>
