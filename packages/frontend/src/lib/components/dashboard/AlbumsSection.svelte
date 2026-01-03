<script lang="ts">
  import { Folder } from 'lucide-svelte';
  import { invalidate } from '$app/navigation';
  import type { AlbumResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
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

  async function handleAlbumUpdate() {
    await invalidate(() => true);
  }

  async function handleAlbumDelete() {
    await invalidate(() => true);
  }
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <h2 class="text-2xl font-bold">{title}</h2>
    <a href="/app/albums" class="btn btn-sm">{viewAll}</a>
  </div>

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
</section>
