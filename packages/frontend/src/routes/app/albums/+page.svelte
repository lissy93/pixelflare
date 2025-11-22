<script lang="ts">
  import { Folder, Plus } from 'lucide-svelte';
  import { invalidate } from '$app/navigation';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import AlbumCard from '$lib/components/albums/AlbumCard.svelte';
  import CreateAlbumModal from '$lib/components/albums/CreateAlbumModal.svelte';
  import { createAlbum } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { AlbumResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  // Get data from load function
  const { data } = $props();

  let albums = $state<AlbumResource[]>(data.albums);
  let showModal = $state(false);

  const pageTitle = $derived.by(() => t(m.albums_title));
  const newAlbumBtn = $derived.by(() => t(m.albums_newAlbum));
  const emptyTitle = $derived.by(() => t(m.albums_empty));
  const emptyDescription = $derived.by(() => t(m.albums_emptyDescription));
  const createAlbumBtn = $derived.by(() => t(m.albums_create));

  // Sync albums when data changes
  $effect(() => {
    albums = data.albums;
  });

  async function handleSaveAlbum(albumName: string, title: string, description: string) {
    try {
      const createdAlbum = await createAlbum({
        album: albumName,
        title: title,
        description: description || undefined,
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
</script>

<svelte:head>
  <title>{pageTitle} - PixelFlare CDN</title>
</svelte:head>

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
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each albums as album (album.album)}
        <AlbumCard {album} onUpdate={handleAlbumUpdate} onDelete={handleAlbumDelete} />
      {/each}
    </div>
  {/if}
</div>

<!-- Create Album Modal -->
<CreateAlbumModal bind:isOpen={showModal} onSave={handleSaveAlbum} />
