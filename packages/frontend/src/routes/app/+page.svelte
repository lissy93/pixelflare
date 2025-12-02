<script lang="ts">
  import { onMount } from 'svelte';
  import { invalidate } from '$app/navigation';
  import QuickUploadSection from '$lib/components/dashboard/QuickUploadSection.svelte';
  import SearchSection from '$lib/components/dashboard/SearchSection.svelte';
  import RecentsSection from '$lib/components/dashboard/RecentsSection.svelte';
  import FavouritesSection from '$lib/components/dashboard/FavouritesSection.svelte';
  import AlbumsSection from '$lib/components/dashboard/AlbumsSection.svelte';
  import MiniStatsOverview from '$lib/components/stats/MiniStatsOverview.svelte';
  import UsageLimitAlert from '$lib/components/dashboard/UsageLimitAlert.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import type { TagResource, UsageLimitInfo } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { getUsageLimits } from '$lib/api/client';

  const { data } = $props();

  let usageLimitAlert = $state<UsageLimitInfo | null>(null);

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

  // Load usage limits on mount (non-blocking, after page is loaded)
  onMount(async () => {
    try {
      const limits = await getUsageLimits();
      // Only show alert if limits enabled and usage > 95%
      if (limits.enabled && limits.percentage > 95) {
        usageLimitAlert = limits;
      }
    } catch (error) {
      // Fail silently - non-critical feature
      console.debug('Failed to load usage limits:', error);
    }
  });
</script>

<PageMeta route="dashboard" />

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

  <!-- Usage Limit Alert (if approaching limit) -->
  {#if usageLimitAlert}
    <UsageLimitAlert
      current={usageLimitAlert.current}
      limit={usageLimitAlert.limit}
      plan={usageLimitAlert.plan}
      percentage={usageLimitAlert.percentage}
    />
  {/if}

  <!-- Quick Upload -->
  <QuickUploadSection />

  <!-- Recent Images -->
  <RecentsSection images={data.images} {tagsMap} onDataChange={handleDataChange} />

  <!-- Mini Stats Overview -->
  <MiniStatsOverview />

  <!-- Albums -->
  <AlbumsSection albums={data.albums} />

  <!-- Favourites -->
  <FavouritesSection images={data.favourites} {tagsMap} onDataChange={handleDataChange} />
</div>
