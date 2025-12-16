<script lang="ts">
  import { Folder, Plus, LayoutGrid, Table } from 'lucide-svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { invalidate } from '$app/navigation';
  import { PAGINATION } from '@pixflare/config';
  import type { UsageStatsResource, AlbumResource } from '$shared/types';
  import type { ImageFlowData } from '$lib/api/client';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import AlbumCard from '$lib/components/albums/AlbumCard.svelte';
  import CreateAlbumModal from '$lib/components/albums/CreateAlbumModal.svelte';
  import TopAlbumsTable from '$lib/components/stats/TopAlbumsTable.svelte';
  import { createAlbum, getUserUsageStats, getImageFlows } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();

  let albums = $state<AlbumResource[]>([]);
  let showModal = $state(false);

  $effect(() => {
    albums = data.albums;
  });
  let viewMode = $state<'tiles' | 'table'>('tiles');
  let usageStats = $state<UsageStatsResource | null>(null);
  let flowsData = $state<ImageFlowData[] | null>(null);
  let statsLoading = $state(false);
  let flowsLoading = $state(false);
  let statsLoaded = $state(false);
  let selectedPeriod = $state(30);

  const pageTitle = $derived.by(() => t(m.albums_title));
  const newAlbumBtn = $derived.by(() => t(m.albums_newAlbum));
  const emptyTitle = $derived.by(() => t(m.albums_empty));
  const emptyDescription = $derived.by(() => t(m.albums_emptyDescription));
  const createAlbumBtn = $derived.by(() => t(m.albums_create));

  // Combine stats with flows for TopAlbumsTable
  const statsWithFlows = $derived.by(() => {
    if (!usageStats || !flowsData) return usageStats;
    return {
      ...usageStats,
      image_flow: flowsData,
    };
  });

  // Sync albums when data changes
  $effect(() => {
    albums = data.albums;
  });

  async function handleSaveAlbum(
    albumName: string,
    title: string,
    description: string,
    permission: 'public' | 'private'
  ) {
    try {
      const createdAlbum = await createAlbum({
        album: albumName,
        title: title,
        description: description || undefined,
        permission,
      });

      // Add the new album to the list immediately
      albums = [...albums, createdAlbum];

      toast.success(t(m.toast_album_created));

      // Reload the page data to ensure consistency
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Create album',
        component: 'AlbumsPage',
      });
      throw err; // Re-throw so modal knows save failed
    }
  }

  async function handleAlbumUpdate(updatedAlbum: AlbumResource) {
    // Update local state immediately for instant UI feedback
    albums = albums.map((a) => (a.album === updatedAlbum.album ? updatedAlbum : a));
    // Also invalidate to ensure server consistency
    await invalidate('/app/albums');
  }

  async function handleAlbumDelete(albumSlug: string) {
    // Remove from local state immediately for instant UI feedback
    albums = albums.filter((a) => a.album !== albumSlug);
    // Also invalidate to ensure server consistency
    await invalidate('/app/albums');
  }

  async function loadStats(period: number = selectedPeriod) {
    statsLoading = true;
    flowsLoading = true;
    try {
      // Load stats and flows in parallel
      const [stats, flows] = await Promise.all([
        getUserUsageStats(period, 0),
        getImageFlows(period, 0, PAGINATION.MAX_LIMIT).catch((err) => {
          handleError(err, { operation: 'Load image flows', component: 'AlbumsPage' });
          return null;
        }),
      ]);

      usageStats = stats;
      flowsData = flows;
      statsLoaded = true;
    } catch (err) {
      handleError(err, { operation: 'Load album stats', component: 'AlbumsPage' });
    } finally {
      statsLoading = false;
      flowsLoading = false;
    }
  }

  function handleViewChange(mode: 'tiles' | 'table') {
    viewMode = mode;
    if (mode === 'table' && !statsLoaded) {
      loadStats();
    }
  }

  function handlePreloadStats() {
    // Only preload if not already loaded and not currently loading
    if (!statsLoaded && !statsLoading && !flowsLoading) {
      loadStats();
    }
  }

  function handlePeriodChange(period: number) {
    selectedPeriod = period;
    loadStats(period);
  }
</script>

<PageMeta route="albums" />

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">{pageTitle}</h1>
    <button class="btn btn-primary" onclick={() => (showModal = true)}>
      <Plus class="w-4 h-4" />
      {newAlbumBtn}
    </button>
  </div>

  {#if albums.length === 0}
    <EmptyState
      icon={Folder}
      title={emptyTitle}
      description={emptyDescription}
      actionText={createAlbumBtn}
      actionOnClick={() => (showModal = true)}
    />
  {:else}
    <!-- View Mode Switcher -->
    <div class="flex justify-end">
      <div class="join">
        <button
          class="btn btn-sm join-item {viewMode === 'tiles' ? 'btn-active' : ''}"
          onclick={() => handleViewChange('tiles')}
        >
          <LayoutGrid class="w-4 h-4" />
        </button>
        <button
          class="btn btn-sm join-item {viewMode === 'table' ? 'btn-active' : ''}"
          onclick={() => handleViewChange('table')}
          onmouseenter={handlePreloadStats}
        >
          <Table class="w-4 h-4" />
        </button>
      </div>
    </div>

    {#if viewMode === 'tiles'}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {#each albums as album (album.album)}
          <AlbumCard {album} onUpdate={handleAlbumUpdate} onDelete={handleAlbumDelete} />
        {/each}
      </div>
    {:else}
      <TopAlbumsTable
        stats={statsWithFlows}
        {albums}
        loading={statsLoading || flowsLoading}
        showPeriodSelector={true}
        bind:selectedPeriod
        onPeriodChange={handlePeriodChange}
      />
    {/if}
  {/if}
</div>

<!-- Create Album Modal -->
<CreateAlbumModal bind:isOpen={showModal} onSave={handleSaveAlbum} />
