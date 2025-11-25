<script lang="ts">
  import { invalidate } from '$app/navigation';
  import QuickUploadSection from '$lib/components/dashboard/QuickUploadSection.svelte';
  import SearchSection from '$lib/components/dashboard/SearchSection.svelte';
  import RecentsSection from '$lib/components/dashboard/RecentsSection.svelte';
  import FavouritesSection from '$lib/components/dashboard/FavouritesSection.svelte';
  import AlbumsSection from '$lib/components/dashboard/AlbumsSection.svelte';
  import MiniStatsOverview from '$lib/components/stats/MiniStatsOverview.svelte';
  import type { TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();

  // Create a performant tags map for O(1) color lookups
  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of data.tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  // Reload function for bulk operations
  async function handleDataChange() {
    await invalidate(() => true);
  }

  const title = $derived.by(() => t(m.dashboard_title));
  const welcome = $derived.by(() => t(m.dashboard_welcome));
</script>

<svelte:head>
  <title>{title} - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-8">
  <!-- Header with Search -->
  <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
    <div>
      <h1 class="text-3xl font-bold mb-2">{title}</h1>
      <p class="opacity-70">{welcome}</p>
    </div>
    <div class="lg:max-w-md w-full">
      <SearchSection compact={true} />
    </div>
  </div>

  <!-- Quick Upload -->
  <QuickUploadSection />

  <!-- Mini Stats Overview -->
  <MiniStatsOverview />

  <!-- Recent Images -->
  <RecentsSection images={data.images} {tagsMap} onDataChange={handleDataChange} />

  <!-- Albums -->
  <AlbumsSection albums={data.albums} />

  <!-- Favourites -->
  <FavouritesSection images={data.favourites} {tagsMap} onDataChange={handleDataChange} />
</div>
