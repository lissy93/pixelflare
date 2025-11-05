<script lang="ts">
  import { CloudUpload, Image as ImageIcon, Folder } from 'lucide-svelte';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import type { ImageResource, TagResource } from '$shared/types';

  // Get data from load function
  let { data } = $props();

  let images = $state<ImageResource[]>(data.images);
  let tags = $state<TagResource[]>(data.tags);

  // Create a performant tags map for O(1) color lookups
  let tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  // Sync data when it changes
  $effect(() => {
    images = data.images;
    tags = data.tags;
});
</script>

<svelte:head>
  <title>Dashboard - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-8">
  <!-- Header -->
  <div>
    <h1 class="text-3xl font-bold mb-2">
      Dashboard
    </h1>
    <p class="opacity-70">
      Welcome to your image CDN
    </p>
  </div>

  <!-- Quick Actions -->
  <div class="grid gap-4 md:grid-cols-3">
    <a href="/app/upload" class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow">
      <div class="card-body flex-row items-center gap-4">
        <div class="p-3 bg-primary text-primary-content rounded-lg">
          <CloudUpload class="w-6 h-6" />
        </div>
        <div class="flex-1">
          <h3 class="font-semibold">Upload Images</h3>
          <p class="text-sm opacity-70">Add new images to your CDN</p>
        </div>
      </div>
    </a>

    <a href="/app/images" class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow">
      <div class="card-body flex-row items-center gap-4">
        <div class="p-3 bg-success text-success-content rounded-lg">
          <ImageIcon class="w-6 h-6" />
        </div>
        <div class="flex-1">
          <h3 class="font-semibold">Browse Images</h3>
          <p class="text-sm opacity-70">View and manage all images</p>
        </div>
      </div>
    </a>

    <a href="/app/albums" class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow">
      <div class="card-body flex-row items-center gap-4">
        <div class="p-3 bg-secondary text-secondary-content rounded-lg">
          <Folder class="w-6 h-6" />
        </div>
        <div class="flex-1">
          <h3 class="font-semibold">Manage Albums</h3>
          <p class="text-sm opacity-70">Organize your images</p>
        </div>
      </div>
    </a>
  </div>

  <!-- Recent Images -->
  <div>
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-2xl font-bold">
        Recent Images
      </h2>
      <a href="/app/images" class="btn btn-sm btn-ghost">View All</a>
    </div>

    {#if images.length === 0}
      <div class="card bg-base-200 shadow-lg">
        <div class="card-body text-center py-12">
          <p class="opacity-70 mb-4">No images yet</p>
          <a href="/app/upload" class="btn btn-primary">Upload Your First Image</a>
        </div>
      </div>
    {:else}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each images as image (image.id)}
          <ImageCard {image} {tagsMap} />
        {/each}
      </div>
    {/if}
  </div>
</div>
