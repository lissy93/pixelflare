<script lang="ts">
  import { onMount } from 'svelte';
  import { Search, Image as ImageIcon } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import { listImages, listAlbums, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { ImageResource } from '$shared/types';

  let loading = $state(true);
  let images = $state<ImageResource[]>([]);
  let albums = $state<string[]>([]);
  let tags = $state<string[]>([]);
  let filterAlbum = $state('');
  let filterTag = $state('');
  let searchQuery = $state('');

  onMount(async () => {
    await Promise.all([loadImages(), loadFilters()]);
  });

  async function loadImages() {
    loading = true;
    try {
      const params: any = { limit: 50 };
      if (filterAlbum) params.album = filterAlbum;
      if (filterTag) params.tag = filterTag;

      const response = await listImages(params);
      images = response.data;
    } catch (err) {
      handleError(err, {
        operation: 'Load images',
        component: 'ImagesPage'
      });
      toast.fromError(err);
    } finally {
      loading = false;
    }
  }

  async function loadFilters() {
    try {
      const [albumsRes, tagsRes] = await Promise.all([listAlbums(), listTags()]);
      albums = albumsRes.data.map(a => a.album);
      tags = tagsRes.data.map(t => t.tag);
    } catch (err) {
      handleError(err, {
        operation: 'Load filters',
        component: 'ImagesPage'
      });
      // Don't show toast for filter loading failures - it's not critical
    }
  }

  $effect(() => {
    loadImages();
  });

  let filteredImages = $derived(
    searchQuery
      ? images.filter(img =>
          img.filename.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : images
  );
</script>

<svelte:head>
  <title>Images - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">
      Images
    </h1>
    <a href="/app/upload" class="btn btn-primary">Upload Image</a>
  </div>

  <!-- Filters -->
  <div class="grid gap-4 md:grid-cols-3">
    <label class="input input-bordered flex items-center gap-2">
      <Search class="w-5 h-5 opacity-70" />
      <input
        type="text"
        bind:value={searchQuery}
        placeholder="Search images..."
        class="grow"
      />
    </label>

    <select
      bind:value={filterAlbum}
      onchange={() => loadImages()}
      class="select select-bordered"
    >
      <option value="">All Albums</option>
      {#each albums as album}
        <option value={album}>{album}</option>
      {/each}
    </select>

    <select
      bind:value={filterTag}
      onchange={() => loadImages()}
      class="select select-bordered"
    >
      <option value="">All Tags</option>
      {#each tags as tag}
        <option value={tag}>{tag}</option>
      {/each}
    </select>
  </div>

  <!-- Images Grid -->
  {#if loading}
    <LoadingSpinner />
  {:else if filteredImages.length === 0}
    <EmptyState
      icon={ImageIcon}
      title="No images found"
      description="Upload your first image to get started"
      actionText="Upload Image"
      actionHref="/app/upload"
    />
  {:else}
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {#each filteredImages as image}
        <ImageCard {image} />
      {/each}
    </div>
  {/if}
</div>
