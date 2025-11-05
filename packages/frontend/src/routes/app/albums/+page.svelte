<script lang="ts">
  import { Folder, Plus } from 'lucide-svelte';
  import { invalidate } from '$app/navigation';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import AlbumCard from '$lib/components/albums/AlbumCard.svelte';
  import { createAlbum } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import type { AlbumResource } from '$shared/types';

  // Get data from load function
  let { data } = $props();

  let albums = $state<AlbumResource[]>(data.albums);
  let showModal = $state(false);
  let newAlbum = $state({ slug: '', title: '', description: '' });
  let creating = $state(false);

  // Sync albums when data changes
  $effect(() => {
    albums = data.albums;
  });

  async function handleCreate() {
    if (creating) return;

    creating = true;

    try {
      const createdAlbum = await createAlbum({
        album: newAlbum.slug,
        title: newAlbum.title,
        description: newAlbum.description || undefined
      });

      // Add the new album to the list immediately
      albums = [...albums, createdAlbum];

      showModal = false;
      newAlbum = { slug: '', title: '', description: '' };
      toast.success('Album created successfully');

      // Reload the page data to ensure consistency
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Create album',
        component: 'AlbumsPage'
      });
      toast.fromError(err);
    } finally {
      creating = false;
    }
  }

  async function handleAlbumUpdate(updatedAlbum: AlbumResource) {
    // Update local state immediately for instant UI feedback
    albums = albums.map(a => a.album === updatedAlbum.album ? updatedAlbum : a);
    // Also invalidate to ensure server consistency
    await invalidate('/app/albums');
  }

  async function handleAlbumDelete(albumSlug: string) {
    // Remove from local state immediately for instant UI feedback
    albums = albums.filter(a => a.album !== albumSlug);
    // Also invalidate to ensure server consistency
    await invalidate('/app/albums');
  }
</script>

<svelte:head>
  <title>Albums - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-3xl font-bold">Albums</h1>
    <button class="btn btn-primary" onclick={() => showModal = true}>
      <Plus class="w-4 h-4" />
      New Album
    </button>
  </div>

  {#if albums.length === 0}
    <EmptyState
      icon={Folder}
      title="No albums yet"
      description="Create albums to organize your images"
      actionText="Create Album"
      actionHref="#"
    />
  {:else}
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each albums as album (album.album)}
        <AlbumCard {album} onUpdate={handleAlbumUpdate} onDelete={handleAlbumDelete} />
      {/each}
    </div>
  {/if}
</div>

<!-- Modal -->
<dialog class="modal" class:modal-open={showModal}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Create Album</h3>

    <form onsubmit={(e) => { e.preventDefault(); handleCreate(); }} class="space-y-4">
      <div class="form-control w-full">
        <label for="slug" class="label">
          <span class="label-text font-medium">Album Slug</span>
        </label>
        <input
          id="slug"
          type="text"
          bind:value={newAlbum.slug}
          placeholder="my-album"
          disabled={creating}
          class="input input-bordered w-full
                 focus:input-primary focus:outline-none transition-colors duration-200"
          required
        />
      </div>

      <div class="form-control w-full">
        <label for="title" class="label">
          <span class="label-text font-medium">Title</span>
        </label>
        <input
          id="title"
          type="text"
          bind:value={newAlbum.title}
          placeholder="My Album"
          disabled={creating}
          class="input input-bordered w-full
                 focus:input-primary focus:outline-none transition-colors duration-200"
          required
        />
      </div>

      <div class="form-control w-full">
        <label for="description" class="label">
          <span class="label-text font-medium">Description (optional)</span>
        </label>
        <textarea
          id="description"
          bind:value={newAlbum.description}
          rows="3"
          disabled={creating}
          class="textarea textarea-bordered w-full resize-none
                 focus:textarea-primary focus:outline-none transition-colors duration-200"
        ></textarea>
      </div>

      <div class="modal-action">
        <button type="button" class="btn btn-ghost min-w-24" onclick={() => showModal = false} disabled={creating}>
          Cancel
        </button>
        <button type="submit" class="btn btn-primary min-w-24" disabled={creating}>
          {#if creating}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          Create
        </button>
      </div>
    </form>
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={() => showModal = false}>close</button>
  </form>
</dialog>
