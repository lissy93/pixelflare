<script lang="ts">
  import type { ImageResource, TagResource } from '$shared/types';
  import { formatRelativeTime, formatBytes } from '$lib/utils/format';
  import { goto, invalidate } from '$app/navigation';
  import { Eye, ExternalLink, Link, Pencil, Trash2, Star } from 'lucide-svelte';
  import ContextMenu, { type ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import { deleteImage, updateImage, addFavourite, removeFavourite } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';

  interface Props {
    image: ImageResource;
    tagsMap?: Map<string, TagResource>;
  }

  let { image, tagsMap = new Map() }: Props = $props();

  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);
  let isHovered = $state(false);
  let isFavourited = $state(image.is_favourited);
  let favouriteLoading = $state(false);

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  function handleView() {
    goto(`/app/gallery/${image.album}/${image.filename}`);
  }

  function handleOpenInNewTab() {
    window.open(image.urls.default, '_blank');
  }

  async function handleCopyDirectLink() {
    try {
      await navigator.clipboard.writeText(image.urls.default);
      toast.success('Link copied to clipboard');
    } catch (err) {
      toast.error('Failed to copy link');
    }
  }

  function handleEditClick() {
    showEditModal = true;
  }

  function handleDeleteClick() {
    showDeleteDialog = true;
  }

  async function handleEditSave(data: { tags: string[]; alt: string }) {
    try {
      await updateImage(image.id, {
        tags: data.tags,
        alt: data.alt
      });

      toast.success('Image updated successfully');

      // Reload the page data to refresh the image list
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Update image',
        component: 'ImageCard'
      });
      toast.fromError(err);
      throw err; // Re-throw so modal knows save failed
    }
  }

  function handleEditCancel() {
    showEditModal = false;
  }

  async function confirmDelete() {
    try {
      await deleteImage(image.id);
      toast.success('Image deleted successfully');

      // Reload the page data to refresh the image list
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Delete image',
        component: 'ImageCard'
      });
      toast.fromError(err);
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }

  async function toggleFavourite(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (favouriteLoading) return;

    favouriteLoading = true;
    const previousState = isFavourited;

    // Optimistic update
    isFavourited = !isFavourited;

    try {
      if (previousState) {
        await removeFavourite(image.id);
        toast.success('Removed from favourites');
      } else {
        await addFavourite(image.id);
        toast.success('Added to favourites');
      }

      // Reload data to keep consistent
      await invalidate(() => true);
    } catch (err) {
      // Revert optimistic update on error
      isFavourited = previousState;
      handleError(err, {
        operation: 'Toggle favourite',
        component: 'ImageCard'
      });
      toast.fromError(err);
    } finally {
      favouriteLoading = false;
    }
  }

  const contextMenuItems: ContextMenuItem[] = [
    {
      label: 'View',
      icon: Eye,
      action: handleView
    },
    {
      label: 'Open in new tab',
      icon: ExternalLink,
      action: handleOpenInNewTab
    },
    {
      label: 'Copy direct link',
      icon: Link,
      action: handleCopyDirectLink
    },
    {
      label: 'Edit',
      icon: Pencil,
      action: handleEditClick,
      separator: true
    },
    {
      label: 'Delete',
      icon: Trash2,
      action: handleDeleteClick,
      danger: true
    }
  ];
</script>

<a
  href="/app/gallery/{image.album}/{image.filename}"
  class="card bg-base-100 shadow-lg hover:shadow-xl transition-shadow"
  oncontextmenu={handleContextMenu}
  onmouseenter={() => isHovered = true}
  onmouseleave={() => isHovered = false}
>
  <!-- Image Preview -->
  <figure class="aspect-video bg-base-300 relative group">
    {#if image.status.uploaded}
      <img
        src={image.urls.variants.w512 || image.urls.default}
        alt={image.alt || image.filename}
        class="w-full h-full object-cover"
        loading="lazy"
      />
    {:else}
      <div class="w-full h-full flex items-center justify-center opacity-50">
        <span class="text-sm">Processing...</span>
      </div>
    {/if}

    <!-- Favourite Star Button -->
    {#if isHovered || isFavourited}
      <button
        class="absolute top-2 right-2 btn btn-circle btn-sm {isFavourited ? 'btn-warning' : 'btn-ghost bg-base-100/80'} transition-all"
        onclick={toggleFavourite}
        disabled={favouriteLoading}
        aria-label={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
      >
        {#if favouriteLoading}
          <span class="loading loading-spinner loading-xs"></span>
        {:else}
          <Star
            class="w-4 h-4 {isFavourited ? 'fill-current' : ''}"
          />
        {/if}
      </button>
    {/if}
  </figure>

  <!-- Info -->
  <div class="card-body p-4">
    <h3 class="card-title text-base truncate" title={image.filename}>
      {image.filename}
    </h3>

    <div class="flex items-center gap-2 text-xs opacity-70">
      <span>{formatRelativeTime(image.created_at)}</span>
      {#if image.info.size_bytes}
        <span>•</span>
        <span>{formatBytes(image.info.size_bytes)}</span>
      {/if}
    </div>

    {#if image.tags.length > 0}
      <div class="flex flex-wrap gap-1 mt-2">
        {#each image.tags.slice(0, 3) as tag (tag)}
          <TagChip {tag} color={tagsMap.get(tag)?.color} />
        {/each}
        {#if image.tags.length > 3}
          <span class="badge badge-ghost badge-sm">+{image.tags.length - 3}</span>
        {/if}
      </div>
    {/if}
  </div>
</a>

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>

<!-- Edit Image Modal -->
<EditImageModal
  bind:isOpen={showEditModal}
  image={image}
  onSave={handleEditSave}
  onCancel={handleEditCancel}
/>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Image?"
  message="Are you sure you want to delete '{image.filename}'? This action cannot be undone."
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
