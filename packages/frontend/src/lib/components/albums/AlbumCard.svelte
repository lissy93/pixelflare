<script lang="ts">
  import { Folder } from '@lucide/svelte';
  import { DEFAULT_ALBUM } from '@pixflare/config';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import FavouriteButton from '$lib/components/ui/FavouriteButton.svelte';
  import EditAlbumModal from '$lib/components/albums/EditAlbumModal.svelte';
  import { updateAlbum, deleteAlbum } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { formatDateTime } from '$lib/utils/format';
  import { getTagColorClass } from '$lib/constants/colors';
  import { t, m } from '$lib/utils/language';
  import { getAlbumContextMenuItems } from '$lib/utils/album-context-menu';
  import type { AlbumResource } from '$shared/types';

  interface Props {
    album: AlbumResource;
    onUpdate?: (album: AlbumResource) => void | Promise<void>;
    onDelete?: (albumSlug: string) => void | Promise<void>;
  }

  const { album, onUpdate, onDelete }: Props = $props();

  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let isHovered = $state(false);
  let isFavourited = $state(false);
  let favouriteLoading = $state(false);

  const isDefaultAlbum = $derived(album.album === DEFAULT_ALBUM);

  // Coloured icon background when the album has a colour, otherwise the theme primary
  const iconClass = $derived(
    album.color ? `${getTagColorClass(album.color)} text-black` : 'bg-primary text-primary-content'
  );

  // Keep local state in sync, but don't stomp on an in-flight optimistic toggle
  $effect(() => {
    if (!favouriteLoading) isFavourited = album.is_favourited ?? false;
  });

  // Format date as "5 Nov '25"
  function formatShortDate(dateStr: string): string {
    const date = new Date(dateStr);
    const day = date.getDate();
    const month = date.toLocaleDateString('en-US', { month: 'short' });
    const year = date.getFullYear().toString().slice(-2);
    return `${day} ${month} '${year}`;
  }

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    // Don't stop propagation - allow other context menus to close via document listener
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  function handleEdit() {
    showEditModal = true;
  }

  function handleDelete() {
    if (isDefaultAlbum) {
      toast.error('Cannot delete default album');
      return;
    }
    showDeleteDialog = true;
  }

  async function toggleFavourite(e?: MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();

    if (favouriteLoading) return;
    favouriteLoading = true;
    const previousState = isFavourited;
    isFavourited = !isFavourited;

    try {
      const updated = await updateAlbum(album.album, { is_favourited: !previousState });
      toast.success(
        previousState ? t(m.toast_removedFromFavourites) : t(m.toast_addedToFavourites)
      );
      await onUpdate?.(updated);
    } catch (err) {
      isFavourited = previousState;
      handleError(err, {
        operation: 'Toggle album favourite',
        component: 'AlbumCard',
        toast: 'Failed to update favourite',
      });
    } finally {
      favouriteLoading = false;
    }
  }

  async function confirmDelete() {
    try {
      await deleteAlbum(album.album);
      toast.success('Album deleted successfully');
      showDeleteDialog = false;
      await onDelete?.(album.album);
    } catch (err) {
      handleError(err, {
        operation: 'Delete album',
        component: 'AlbumCard',
        toast: 'Failed to delete album',
      });
    }
  }

  function closeDeleteDialog() {
    showDeleteDialog = false;
  }

  const contextMenuItems = $derived(
    getAlbumContextMenuItems({
      album,
      onEdit: handleEdit,
      onDelete: handleDelete,
      onToggleFavourite: toggleFavourite,
    })
  );
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="relative h-full"
  onmouseenter={() => (isHovered = true)}
  onmouseleave={() => (isHovered = false)}
>
  <a
    href="/app/albums/{album.album}"
    class="card h-full bg-base-200 shadow-lg hover:shadow-xl transition-shadow"
    oncontextmenu={handleContextMenu}
  >
    <div class="card-body flex-row items-start gap-4">
      <div class="p-3 {iconClass} rounded-lg">
        <Folder class="w-6 h-6" />
      </div>
      <div class="flex-1 min-w-0">
        <h3 class="font-semibold truncate pr-8">{album.title}</h3>
        {#if album.description}
          <p class="text-sm opacity-70 line-clamp-2 mt-1">{album.description}</p>
        {/if}
        <div class="flex items-center gap-4 mt-2 text-xs opacity-70">
          <span>{album.count} images</span>
          <span>•</span>
          <span class="tooltip" data-tip={formatDateTime(album.updated_at)}>
            {formatShortDate(album.updated_at)}
          </span>
        </div>
      </div>
    </div>
  </a>

  <FavouriteButton
    {isFavourited}
    loading={favouriteLoading}
    visible={isHovered}
    onToggle={toggleFavourite}
  />
</div>

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>

<!-- Edit Modal -->
<EditAlbumModal bind:isOpen={showEditModal} {album} onSave={onUpdate} />

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.albums_delete_title)}
  message={t(m.albums_delete_message, { title: album.title })}
  confirmLabel={t(m.common_delete)}
  variant="danger"
  warningMessage={t(m.albums_delete_warning, {
    imageText: `${album.count} ${album.count === 1 ? 'image' : 'images'}`,
  })}
  onConfirm={confirmDelete}
  onCancel={closeDeleteDialog}
/>
