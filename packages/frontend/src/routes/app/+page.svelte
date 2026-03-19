<script lang="ts">
  import { onMount } from 'svelte';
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
  import { isSectionVisible } from '$lib/utils/homepage-sections';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { favouritesStore } from '$lib/stores/library-state/favourites.svelte';

  const { data } = $props();

  let usageLimitAlert = $state<UsageLimitInfo | null>(null);

  // Seed stores with SSR data (prevents SidebarNav re-fetch)
  $effect(() => {
    if (data.albums.length > 0) albumsStore.seed(data.albums);
    if (data.tags.length > 0) tagsStore.seed(data.tags);
    if (data.favourites.length > 0) favouritesStore.seed(data.favourites);
  });

  const tagsMap = $derived.by(() => {
    const map = new Map<string, TagResource>();
    for (const tag of data.tags) {
      map.set(tag.tag, tag);
    }
    return map;
  });

  const title = $derived.by(() => t(m.dashboard_title));
  const welcome = $derived.by(() => t(m.dashboard_welcome));

  // Compute section visibility based on settings
  const showQuickUpload = $derived(isSectionVisible('quick-upload'));
  const showRecentImages = $derived(isSectionVisible('recent-images'));
  const showStats = $derived(isSectionVisible('mini-stats'));
  const showAlbums = $derived(isSectionVisible('albums'));
  const showFavourites = $derived(isSectionVisible('favourites'));

  // Check if all sections are hidden
  const allSectionsHidden = $derived(
    !showQuickUpload && !showRecentImages && !showStats && !showAlbums && !showFavourites
  );

  // Load usage limits on mount
  onMount(async () => {
    try {
      const limits = await getUsageLimits();
      // Only show alert if limits enabled and usage > 95%
      if (limits.enabled && limits.percentage > 95) {
        usageLimitAlert = limits;
      }
    } catch {
      // Fail silently - non-critical feature (usage limits load failed)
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
  {#if showQuickUpload}
    <QuickUploadSection />
  {/if}

  <!-- Recent Images -->
  {#if showRecentImages}
    <RecentsSection images={data.images} {tagsMap} />
  {/if}

  <!-- Mini Stats Overview -->
  {#if showStats}
    <MiniStatsOverview />
  {/if}

  <!-- Albums -->
  {#if showAlbums}
    <AlbumsSection albums={data.albums} />
  {/if}

  <!-- Favourites -->
  {#if showFavourites}
    <FavouritesSection images={data.favourites} {tagsMap} />
  {/if}

  <!-- Empty State: All sections hidden -->
  {#if allSectionsHidden}
    <div class="flex flex-col items-center text-center justify-center gap-6 py-2 md:py-16">
      <h1 class="text-3xl font-bold opacity-30">Pixelflare</h1>
      <img
        src="/icons/icon-512x512.png"
        alt={t(m.settings_noSections)}
        class="mx-auto mt-8 mb-4 w-32 opacity-30"
      />
      <a
        href="/app/settings/appearance#appearance-homepage-sections"
        class="btn btn-sm btn-soft opacity-70 hover:opacity-100 mx-auto"
      >
        Edit Homepage
      </a>
    </div>
  {/if}
</div>
