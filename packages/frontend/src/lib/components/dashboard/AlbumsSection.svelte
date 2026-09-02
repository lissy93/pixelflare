<script lang="ts">
  import { Folder } from '@lucide/svelte';
  import { invalidate } from '$app/navigation';
  import type { AlbumResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { isSectionCollapsed } from '$lib/utils/homepage-sections';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import CollapsibleSection from './CollapsibleSection.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import AlbumCard from '$lib/components/albums/AlbumCard.svelte';

  interface Props {
    albums: AlbumResource[];
  }

  const { albums }: Props = $props();

  const title = $derived.by(() => t(m.dashboard_albums_title));
  const viewAll = $derived.by(() => t(m.dashboard_albums_viewAll));
  const emptyTitle = $derived.by(() => t(m.dashboard_albums_empty));
  const emptyDescription = $derived.by(() => t(m.dashboard_albums_emptyDescription));

  // Reload page data too, the rendered list comes from the page load not the store
  async function handleAlbumUpdate() {
    albumsStore.refresh();
    await invalidate(() => true);
  }

  async function handleAlbumDelete() {
    albumsStore.refresh();
    await invalidate(() => true);
  }
</script>

<CollapsibleSection
  id="albums"
  {title}
  viewAllHref="/app/albums"
  viewAllText={viewAll}
  defaultCollapsed={isSectionCollapsed('albums')}
>
  {#if albums.length === 0}
    <EmptyState
      icon={Folder}
      fullWidth={true}
      title={emptyTitle}
      description={emptyDescription}
      showCard={true}
    />
  {:else}
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each albums.slice(0, 6) as album}
        <AlbumCard {album} onUpdate={handleAlbumUpdate} onDelete={handleAlbumDelete} />
      {/each}
    </div>
  {/if}
</CollapsibleSection>
