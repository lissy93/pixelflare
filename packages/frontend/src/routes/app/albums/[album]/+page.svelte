<script lang="ts">
  import {
    Folder,
    Star,
    EllipsisVertical,
    Pencil,
    Trash2,
    Upload,
    Download,
    Globe,
    Share2,
  } from '@lucide/svelte';
  import { goto } from '$app/navigation';
  import { onMount } from 'svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import ShareModal from '$lib/components/ui/ShareModal.svelte';
  import EditAlbumModal from '$lib/components/albums/EditAlbumModal.svelte';
  import { deleteAlbum, listImages } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { PAGINATION, DEFAULT_ALBUM } from '@pixflare/config';
  import { loadMoreImages, setupInfiniteScroll } from '$lib/utils/pagination';
  import { downloadAlbum } from '$lib/actions/album-actions';
  import { authStore } from '$lib/stores/auth.svelte';
  import { albumsStore } from '$lib/stores/library-state/albums.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import type { AlbumResource, ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { tooltip } from '$lib/actions/tooltip';
  import { getTagColorClass } from '$lib/constants/colors';

  const { data } = $props();

  let album = $state<AlbumResource>({} as AlbumResource);
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let showShareModal = $state(false);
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
    tagsStore.fetch();

    return setupInfiniteScroll(
      () => !loadingMore && !!nextCursor && !searchMode && !prefetchTriggered,
      () => {
        prefetchTriggered = true;
        handleLoadMore();
      }
    );
  });

  $effect(() => {
    void images;
    prefetchTriggered = false;
  });

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;
    loadingMore = true;
    try {
      const result = await loadMoreImages(
        images,
        () =>
          listImages({ album: album.album, limit: PAGINATION.DEFAULT_LIMIT, cursor: nextCursor! }),
        'AlbumPage'
      );
      images = result.images;
      nextCursor = result.nextCursor;
    } catch {
      // Already handled by loadMoreImages
    } finally {
      loadingMore = false;
    }
  }

  function openEditModal() {
    showEditModal = true;
  }

  function openDeleteDialog() {
    showDeleteDialog = true;
  }

  async function handleAlbumSaved(updated: AlbumResource) {
    album = updated;
    albumsStore.refresh();
  }

  async function handleDelete() {
    if (deleting) return;

    deleting = true;

    try {
      await deleteAlbum(album.album);
      toast.success(t(m.toast_album_deleted));
      albumsStore.refresh();
      await goto('/app/albums');
    } catch (err) {
      handleError(err, {
        operation: 'Delete album',
        component: 'AlbumPage',
        toast: 'Failed to delete album',
      });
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
        {#if album.color}
          <div class="p-2 {getTagColorClass(album.color)} text-black rounded-lg">
            <Folder class="w-5 h-5" />
          </div>
        {/if}
        <h1 class="text-3xl font-bold truncate">
          {album.title}
        </h1>
        {#if album.is_favourited}
          <span
            class="shrink-0"
            use:tooltip={{ text: t(m.albums_favouriteLabel), position: 'bottom' }}
          >
            <Star class="w-5 h-5 text-warning fill-current" />
          </span>
        {/if}
        {#if album.permission === 'public' && owner}
          <a
            href="/u/{owner}/{album.album}"
            target="_blank"
            class="badge badge-sm badge-success hover:badge-success/80 transition-colors"
            use:tooltip={{ text: t(m.albums_publicTooltip), position: 'bottom' }}
          >
            {t(m.albums_public)}
          </a>
        {:else}
          <span
            class="badge badge-sm badge-ghost"
            use:tooltip={{ text: t(m.albums_privateTooltip), position: 'bottom' }}
          >
            {t(m.albums_private)}
          </span>
        {/if}
      </div>
      {#if album.description}
        <p class="text-base-content/70 mt-2">{album.description}</p>
      {/if}
      <p class="text-sm text-base-content/60 mt-2">
        {album.count}
        {album.count === 1 ? t(m.images_image) : t(m.images_images)}
      </p>
    </div>

    <div class="flex items-center gap-2">
      <a href="/app/upload?album={album.album}" class="btn btn-primary">
        <Upload class="w-4 h-4" />
        {t(m.upload_uploadImage)}
      </a>

      <!-- Dropdown Menu -->
      <div class="dropdown dropdown-end">
        <button tabindex="0" class="btn btn-square">
          <EllipsisVertical class="w-5 h-5" />
        </button>
        <ul class="dropdown-content menu bg-base-200 rounded-box z-[1] w-52 p-2 shadow-lg">
          {#if album.permission === 'public'}
            <li class="menu-title pt-3">
              <span>{t(m.albums_visibilityPublic)}</span>
            </li>
            <li>
              <button onclick={handleOpenPublicPage}>
                <Globe class="w-4 h-4" />
                {t(m.public_openPublicPage)}
              </button>
            </li>
            <li>
              <button onclick={handleShareAlbum}>
                <Share2 class="w-4 h-4" />
                {t(m.public_shareAlbum)}
              </button>
            </li>
          {/if}

          <li class="menu-title pt-3">
            <span>{t(m.common_actions)}</span>
          </li>
          <li>
            <button onclick={openEditModal}>
              <Pencil class="w-4 h-4" />
              {t(m.albums_edit)}
            </button>
          </li>
          <li class="tooltip tooltip-left" data-tip={album.count === 0 ? t(m.albums_isEmpty) : ''}>
            <button
              onclick={handleDownloadAlbum}
              disabled={downloading || album.count === 0}
              class:opacity-50={album.count === 0}
              class:cursor-not-allowed={album.count === 0}
            >
              <Download class="w-4 h-4" />
              {t(m.albums_download)}
            </button>
          </li>
          <li
            class="tooltip tooltip-left"
            data-tip={isDefaultAlbum ? t(m.albums_cannotDeleteDefault) : ''}
          >
            <button
              onclick={openDeleteDialog}
              class="text-error"
              class:opacity-50={isDefaultAlbum}
              class:cursor-not-allowed={isDefaultAlbum}
              disabled={isDefaultAlbum}
            >
              <Trash2 class="w-4 h-4" />
              {t(m.common_delete)}
            </button>
          </li>
        </ul>
      </div>
    </div>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    tags={tagsStore.tags}
    fixedAlbum={album.album}
    emptyStateTitle={t(m.images_albumEmpty)}
    emptyStateDescription={t(m.images_albumEmptyDescription)}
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
<EditAlbumModal bind:isOpen={showEditModal} {album} onSave={handleAlbumSaved} />

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.albums_delete_title)}
  message={t(m.albums_delete_message, { title: album.title })}
  confirmLabel={t(m.common_delete)}
  variant="danger"
  warningMessage={t(m.albums_delete_warning, {
    imageText: `${album.count} ${album.count === 1 ? t(m.images_image) : t(m.images_images)}`,
  })}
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
