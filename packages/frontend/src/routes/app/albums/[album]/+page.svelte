<script lang="ts">
  import { EllipsisVertical, Pencil, Trash2, Upload, Download, Globe, Share2 } from 'lucide-svelte';
  import { goto, invalidate } from '$app/navigation';
  import { onMount } from 'svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ShareModal from '$lib/components/ui/ShareModal.svelte';
  import { updateAlbum, deleteAlbum, listTags, listImages } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import { downloadAlbum } from '$lib/actions/album-actions';
  import { authStore } from '$lib/stores/auth.svelte';
  import type { AlbumResource, TagResource, ImageResource } from '$shared/types';

  const DEFAULT_ALBUM = 'images';

  const { data } = $props();

  let album = $state<AlbumResource>({} as AlbumResource);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let tags = $state<TagResource[]>([]);
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let showShareModal = $state(false);
  let editingAlbum = $state({
    title: '',
    description: '',
    permission: 'private' as 'public' | 'private',
  });
  let updating = $state(false);
  let deleting = $state(false);
  let downloading = $state(false);
  let prefetchTriggered = $state(false);
  let searchMode = $state(false);

  const owner = $derived(authStore.userInfo?.owner || authStore.mockUser?.owner || '');

  $effect(() => {
    album = data.album;
    images = data.images;
    nextCursor = data.nextCursor;
  });

  const isDefaultAlbum = $derived(album.album === DEFAULT_ALBUM);

  onMount(() => {
    (async () => {
      try {
        const tagsRes = await listTags();
        tags = tagsRes.data;
      } catch (err) {
        handleError(err, {
          operation: 'Load tags',
          component: 'AlbumPage',
        });
      }
    })();

    const handleScroll = () => {
      if (loadingMore || !nextCursor || searchMode || prefetchTriggered) {
        return;
      }

      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;

      const scrollPercentage = (scrollTop + windowHeight) / documentHeight;
      if (scrollPercentage > 0.85) {
        prefetchTriggered = true;
        handleLoadMore();
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  });

  $effect(() => {
    void images;
    prefetchTriggered = false;
  });

  async function handleDataChange() {
    await invalidate(() => true);
  }

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;

    // Check if we're approaching memory limit
    const warning = getMemoryWarning(images.length);
    if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
      toast.warn(warning);
    }

    // Prevent loading if at limit
    if (images.length >= MAX_ITEMS_IN_MEMORY) {
      toast.warn(
        `Maximum of ${MAX_ITEMS_IN_MEMORY} images loaded. Use filters or search to find specific images.`
      );
      return;
    }

    loadingMore = true;
    try {
      const response = await listImages({
        album: album.album,
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: nextCursor,
      });

      const newImages = [...images, ...response.data];
      const { items: limitedImages, limitReached } = enforceMemoryLimit(
        newImages,
        MAX_ITEMS_IN_MEMORY,
        false
      );

      images = limitedImages;
      nextCursor = limitReached ? null : response.next_cursor;

      if (limitReached) {
        toast.warn(`Displaying last ${MAX_ITEMS_IN_MEMORY} images. Use filters to narrow results.`);
      }
    } catch (err) {
      handleError(err, {
        operation: 'Load more images',
        component: 'AlbumPage',
      });
      toast.fromError(err);
    } finally {
      loadingMore = false;
    }
  }

  function openEditModal() {
    editingAlbum = {
      title: album.title,
      description: album.description || '',
      permission: album.permission,
    };
    showEditModal = true;
  }

  function openDeleteDialog() {
    showDeleteDialog = true;
  }

  async function handleUpdate() {
    if (updating) return;

    updating = true;

    try {
      const updatedAlbum = await updateAlbum(album.album, {
        title: editingAlbum.title,
        description: editingAlbum.description || undefined,
        permission: editingAlbum.permission,
      });

      // Update local state immediately
      album = updatedAlbum;

      showEditModal = false;
      toast.success('Album updated successfully');

      // Reload data from server to ensure consistency
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Update album',
        component: 'AlbumPage',
      });
      toast.fromError(err);
    } finally {
      updating = false;
    }
  }

  async function handleDelete() {
    if (deleting) return;

    deleting = true;

    try {
      await deleteAlbum(album.album);
      toast.success('Album deleted successfully');
      await goto('/app/albums');
    } catch (err) {
      handleError(err, {
        operation: 'Delete album',
        component: 'AlbumPage',
      });
      toast.fromError(err);
      deleting = false;
    }
  }

  async function handleDownloadAlbum() {
    if (downloading) return;

    downloading = true;
    try {
      await downloadAlbum(album.album, album.title, album.count);
    } finally {
      downloading = false;
    }
  }

  function handleOpenPublicPage() {
    if (!owner) return;
    window.open(`/u/${owner}/${album.album}`, '_blank');
  }

  function handleShareAlbum() {
    showShareModal = true;
  }
</script>

<PageMeta
  route="album"
  dynamic={{ albumName: album.title, imageCount: images.length }}
  ogContext={{ albumImages: images }}
/>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-start justify-between gap-4">
    <div class="flex-1 min-w-0">
      <div class="flex items-center gap-3">
        <h1 class="text-3xl font-bold truncate">
          {album.title}
        </h1>
        <span
          class="badge badge-sm"
          class:badge-success={album.permission === 'public'}
          class:badge-ghost={album.permission === 'private'}
        >
          {album.permission === 'public' ? 'Public' : 'Private'}
        </span>
      </div>
      {#if album.description}
        <p class="text-base-content/70 mt-2">{album.description}</p>
      {/if}
      <p class="text-sm text-base-content/60 mt-2">
        {album.count}
        {album.count === 1 ? 'image' : 'images'}
      </p>
    </div>

    <div class="flex items-center gap-2">
      <a href="/app/upload?album={album.album}" class="btn btn-primary">
        <Upload class="w-4 h-4" />
        Upload Image
      </a>

      <!-- Dropdown Menu -->
      <div class="dropdown dropdown-end">
        <button tabindex="0" class="btn btn-square">
          <EllipsisVertical class="w-5 h-5" />
        </button>
        <ul class="dropdown-content menu bg-base-200 rounded-box z-[1] w-52 p-2 shadow-lg">
          {#if album.permission === 'public'}
            <li class="menu-title pt-3">
              <span>Public</span>
            </li>
            <li>
              <button onclick={handleOpenPublicPage}>
                <Globe class="w-4 h-4" />
                Open Public Page
              </button>
            </li>
            <li>
              <button onclick={handleShareAlbum}>
                <Share2 class="w-4 h-4" />
                Share Album
              </button>
            </li>
          {/if}

          <li class="menu-title pt-3">
            <span>Actions</span>
          </li>
          <li>
            <button onclick={openEditModal}>
              <Pencil class="w-4 h-4" />
              Edit Album
            </button>
          </li>
          <li class="tooltip tooltip-left" data-tip={album.count === 0 ? 'Album is empty' : ''}>
            <button
              onclick={handleDownloadAlbum}
              disabled={downloading || album.count === 0}
              class:opacity-50={album.count === 0}
              class:cursor-not-allowed={album.count === 0}
            >
              <Download class="w-4 h-4" />
              Download Album
            </button>
          </li>
          <li
            class="tooltip tooltip-left"
            data-tip={isDefaultAlbum ? 'Cannot delete default album' : ''}
          >
            <button
              onclick={openDeleteDialog}
              class="text-error"
              class:opacity-50={isDefaultAlbum}
              class:cursor-not-allowed={isDefaultAlbum}
              disabled={isDefaultAlbum}
            >
              <Trash2 class="w-4 h-4" />
              Delete Album
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    {tags}
    fixedAlbum={album.album}
    emptyStateTitle="No images in this album"
    emptyStateDescription="Upload your first image to this album"
    onDataChange={handleDataChange}
  />

  {#if !searchMode && images.length > 0}
    <Pagination
      hasMore={!!nextCursor}
      loading={loadingMore}
      onLoadMore={handleLoadMore}
      totalShown={images.length}
    />
  {/if}
</div>

<!-- Edit Modal -->
<dialog class="modal" class:modal-open={showEditModal}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Edit Album</h3>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleUpdate();
      }}
      class="space-y-4"
    >
      <div class="form-control w-full">
        <label for="title" class="label">
          <span class="label-text font-medium">Title</span>
        </label>
        <input
          id="title"
          type="text"
          bind:value={editingAlbum.title}
          placeholder="My Album"
          disabled={updating}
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
          bind:value={editingAlbum.description}
          rows="3"
          disabled={updating}
          class="textarea textarea-bordered w-full resize-none
                 focus:textarea-primary focus:outline-none transition-colors duration-200"
        ></textarea>
      </div>

      <div class="form-control w-full">
        <label for="permission" class="label">
          <span class="label-text font-medium">Public Profile Permission</span>
        </label>
        <select
          id="permission"
          bind:value={editingAlbum.permission}
          class="select select-bordered w-full focus:select-primary focus:outline-none"
          disabled={updating}
        >
          <option value="private">Private - Not listed on public profile</option>
          <option value="public">Public - Listed on public profile</option>
        </select>
        <div class="label">
          <span class="label-text-alt opacity-70">
            Controls whether this album appears on your public profile page
          </span>
        </div>
      </div>

      <div class="modal-action">
        <button
          type="button"
          class="btn btn-ghost min-w-24"
          onclick={() => (showEditModal = false)}
          disabled={updating}
        >
          Cancel
        </button>
        <button type="submit" class="btn btn-primary min-w-24" disabled={updating}>
          {#if updating}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          Save
        </button>
      </div>
    </form>
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={() => (showEditModal = false)}>close</button>
  </form>
</dialog>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Album"
  message="Are you sure you want to delete this album?"
  confirmLabel="Delete"
  variant="danger"
  warningMessage="{album.count} {album.count === 1
    ? 'image'
    : 'images'} will be marked for deletion. This operation cannot be undone."
  onConfirm={handleDelete}
  onCancel={() => (showDeleteDialog = false)}
/>

<!-- Share Album Modal -->
{#if album.permission === 'public' && owner}
  <ShareModal
    bind:isOpen={showShareModal}
    title={album.title}
    url={`${typeof window !== 'undefined' ? window.location.origin : ''}/u/${owner}/${album.album}`}
    shareText={`Check out my album: ${album.title}`}
    onClose={() => (showShareModal = false)}
  />
{/if}
