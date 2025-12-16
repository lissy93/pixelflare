<script lang="ts">
  import { Folder, Eye, Pencil, Trash2 } from 'lucide-svelte';
  import { goto } from '$app/navigation';
  import ContextMenu, { type ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import { updateAlbum, deleteAlbum } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { formatDateTime } from '$lib/utils/format';
  import { t, m } from '$lib/utils/language';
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
  let editingAlbum = $state({
    title: '',
    description: '',
    permission: 'private' as 'public' | 'private',
  });
  let updating = $state(false);

  const DEFAULT_ALBUM = 'images';
  const isDefaultAlbum = $derived(album.album === DEFAULT_ALBUM);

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
    e.stopPropagation();
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  function handleView() {
    goto(`/app/albums/${album.album}`);
  }

  function handleEdit() {
    editingAlbum = {
      title: album.title,
      description: album.description || '',
      permission: album.permission,
    };
    showEditModal = true;
  }

  function handleDelete() {
    if (isDefaultAlbum) {
      toast.error('Cannot delete default album');
      return;
    }
    showDeleteDialog = true;
  }

  async function confirmUpdate() {
    if (updating) return;
    updating = true;

    try {
      const updatedAlbum = await updateAlbum(album.album, {
        title: editingAlbum.title,
        description: editingAlbum.description || undefined,
        permission: editingAlbum.permission,
      });

      toast.success('Album updated successfully');
      showEditModal = false;
      await onUpdate?.(updatedAlbum);
    } catch (err) {
      handleError(err, { operation: 'Update album', component: 'AlbumCard' });
      toast.fromError(err);
    } finally {
      updating = false;
    }
  }

  function closeEditModal() {
    showEditModal = false;
  }

  async function confirmDelete() {
    try {
      await deleteAlbum(album.album);
      toast.success('Album deleted successfully');
      showDeleteDialog = false;
      await onDelete?.(album.album);
    } catch (err) {
      handleError(err, { operation: 'Delete album', component: 'AlbumCard' });
      toast.fromError(err);
    }
  }

  function closeDeleteDialog() {
    showDeleteDialog = false;
  }

  const contextMenuItems: ContextMenuItem[] = [
    { label: 'View Album', icon: Eye, action: handleView },
    { label: 'Edit Album', icon: Pencil, action: handleEdit, separator: true },
    { label: 'Delete Album', icon: Trash2, action: handleDelete, danger: true },
  ];
</script>

<a
  href="/app/albums/{album.album}"
  class="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow"
  oncontextmenu={handleContextMenu}
>
  <div class="card-body flex-row items-start gap-4">
    <div class="p-3 bg-primary text-primary-content rounded-lg">
      <Folder class="w-6 h-6" />
    </div>
    <div class="flex-1 min-w-0">
      <h3 class="font-semibold truncate">{album.title}</h3>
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

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>

<!-- Edit Modal -->
<dialog class="modal" class:modal-open={showEditModal}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">{t(m.albums_edit)}</h3>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        confirmUpdate();
      }}
      class="space-y-4"
    >
      <div class="form-control w-full">
        <label for="title" class="label">
          <span class="label-text font-medium">{t(m.albums_title_label)}</span>
        </label>
        <input
          id="title"
          type="text"
          bind:value={editingAlbum.title}
          placeholder={t(m.albums_title_placeholder)}
          disabled={updating}
          class="input input-bordered w-full focus:input-primary focus:outline-none transition-colors duration-200"
          required
        />
      </div>

      <div class="form-control w-full">
        <label for="description" class="label">
          <span class="label-text font-medium">{t(m.albums_description_label)}</span>
        </label>
        <textarea
          id="description"
          bind:value={editingAlbum.description}
          rows="3"
          disabled={updating}
          class="textarea textarea-bordered w-full resize-none focus:textarea-primary focus:outline-none transition-colors duration-200"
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
          onclick={closeEditModal}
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
    <button onclick={closeEditModal}>close</button>
  </form>
</dialog>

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
