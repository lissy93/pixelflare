<script lang="ts">
  import type { ImageResource, TagResource } from '$shared/types';
  import { formatRelativeTime, formatBytes } from '$lib/utils/format';
  import { formatExpiresIn } from '$lib/utils/expirationFormat';
  import { getImageUrl } from '$lib/utils/cdn';
  import { goto, invalidate } from '$app/navigation';
  import { onMount } from 'svelte';
  import {
    Eye,
    ExternalLink,
    Link,
    Pencil,
    Trash2,
    Star,
    Trash,
    Clock,
    Loader,
    CircleAlert,
    Scale,
    Undo2,
    Check,
    Album,
    Bomb,
    Lock,
  } from 'lucide-svelte';
  import { LICENSES } from '@pixflare/config';
  import { DEFAULT_ALBUM } from '@pixflare/config';
  import ContextMenu, { type ContextMenuItem } from '$lib/components/ui/ContextMenu.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import EditImageModal from '$lib/components/images/EditImageModal.svelte';
  import TagChip from '$lib/components/images/TagChip.svelte';
  import { tagsStore } from '$lib/stores/tags.svelte';
  import {
    deleteImage,
    restoreImage,
    updateImage,
    addFavourite,
    removeFavourite,
  } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { fade, fly } from 'svelte/transition';
  import { t, m } from '$lib/utils/language';

  onMount(() => tagsStore.fetch());

  interface Props {
    image: ImageResource;
    tagsMap?: Map<string, TagResource>;
    isSelected?: boolean;
    isRangePreview?: boolean;
    showAlbumBadge?: boolean;
    onToggleSelection?: (shiftKey: boolean, ctrlKey: boolean) => void;
    onHover?: (shiftKey: boolean) => void;
    onFavouriteChange?: (imageId: string, isFavourited: boolean) => void | Promise<void>;
    onPermanentDelete?: (image: ImageResource) => void;
    showDeletionInfo?: boolean;
    getDaysUntilDeletion?: (image: ImageResource) => number;
  }

  const {
    image,
    tagsMap = new Map(),
    isSelected = false,
    isRangePreview = false,
    showAlbumBadge = false,
    onToggleSelection,
    onHover,
    onFavouriteChange,
    onPermanentDelete,
    showDeletionInfo = false,
    getDaysUntilDeletion,
  }: Props = $props();

  let showContextMenu = $state(false);
  let contextMenuPosition = $state({ x: 0, y: 0 });
  let showDeleteDialog = $state(false);
  let showEditModal = $state(false);
  let isHovered = $state(false);
  let isFavourited = $state(false);
  let favouriteLoading = $state(false);
  let imageLoadError = $state(false);
  let isPendingDelete = $state(false);
  let isPendingRestore = $state(false);
  let imageLoading = $state(true);
  let imageLoaded = $state(false);

  $effect(() => {
    isFavourited = image.is_favourited;
  });

  const isDeletedOrExpired = $derived(
    image.status.deleted_at !== null ||
      (image.expiration_date !== null && new Date(image.expiration_date) <= new Date())
  );

  function handleContextMenu(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    contextMenuPosition = { x: e.clientX, y: e.clientY };
    showContextMenu = true;
  }

  function handleSelectionToggle(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onToggleSelection?.(e.shiftKey, e.ctrlKey || e.metaKey);
  }

  function handleMouseMove(e: MouseEvent) {
    onHover?.(e.shiftKey);
  }

  function handleView() {
    goto(`/app/albums/${image.album}/${image.filename}`);
  }

  function handleOpenInNewTab() {
    window.open(image.urls.default, '_blank');
  }

  async function handleCopyDirectLink() {
    try {
      await navigator.clipboard.writeText(image.urls.default);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Failed to copy link');
    }
  }

  function handleEditClick() {
    showEditModal = true;
  }

  function handleDeleteClick() {
    showDeleteDialog = true;
  }

  async function handleEditSave(data: {
    tags: string[];
    alt: string;
    visibility: 'public' | 'private' | 'unlisted';
  }) {
    try {
      await updateImage(image.id, {
        tags: data.tags,
        alt: data.alt,
        visibility: data.visibility,
      });

      toast.success('Image updated successfully');

      // Reload the page data to refresh the image list
      await invalidate(() => true);
    } catch (err) {
      handleError(err, {
        operation: 'Update image',
        component: 'ImageCard',
      });
      toast.fromError(err);
      throw err; // Re-throw so modal knows save failed
    }
  }

  function handleEditCancel() {
    showEditModal = false;
  }

  async function confirmDelete() {
    // Optimistically show pending delete badge
    isPendingDelete = true;

    try {
      await deleteImage(image.id);
      toast.success('Image deleted successfully');

      // Reload the page data to refresh the image list
      await invalidate(() => true);
    } catch (err) {
      // Revert optimistic update on error
      isPendingDelete = false;
      handleError(err, {
        operation: 'Delete image',
        component: 'ImageCard',
      });
      toast.fromError(err);
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }

  async function handleRestoreClick() {
    // Optimistically show restoring badge
    isPendingRestore = true;
    isPendingDelete = false;

    try {
      await restoreImage(image.id);
      toast.success('Image restored successfully');

      // Reload the page data to refresh the image list
      await invalidate(() => true);
    } catch (err) {
      // Revert optimistic update on error
      isPendingRestore = false;
      if (image.status.deleted_at) {
        isPendingDelete = true;
      }
      handleError(err, {
        operation: 'Restore image',
        component: 'ImageCard',
      });
      toast.fromError(err);
    }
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

      // Notify parent if callback provided (for client-side data like favourites page)
      if (onFavouriteChange) {
        await onFavouriteChange(image.id, !previousState);
      } else {
        // Only reload if no callback (for pages using SvelteKit load function)
        await invalidate(() => true);
      }
    } catch (err) {
      // Revert optimistic update on error
      isFavourited = previousState;
      handleError(err, {
        operation: 'Toggle favourite',
        component: 'ImageCard',
      });
      toast.fromError(err);
    } finally {
      favouriteLoading = false;
    }
  }

  function handlePermanentDeleteClick() {
    onPermanentDelete?.(image);
  }

  const contextMenuItems = $derived<ContextMenuItem[]>(
    image.status.deleted_at || isPendingDelete
      ? [
          {
            label: 'Restore',
            icon: Undo2,
            action: handleRestoreClick,
          },
          ...(onPermanentDelete
            ? [
                {
                  label: 'Permanently Delete',
                  icon: Trash,
                  action: handlePermanentDeleteClick,
                  danger: true,
                  separator: true,
                },
              ]
            : []),
          {
            label: t(m.images_view),
            icon: Eye,
            action: handleView,
          },
          {
            label: 'Open in new tab',
            icon: ExternalLink,
            action: handleOpenInNewTab,
          },
          {
            label: t(m.images_copy_url),
            icon: Link,
            action: handleCopyDirectLink,
          },
        ]
      : [
          {
            label: t(m.images_view),
            icon: Eye,
            action: handleView,
          },
          {
            label: 'Open in new tab',
            icon: ExternalLink,
            action: handleOpenInNewTab,
          },
          {
            label: t(m.images_copy_url),
            icon: Link,
            action: handleCopyDirectLink,
          },
          {
            label: 'Edit',
            icon: Pencil,
            action: handleEditClick,
            separator: true,
          },
          {
            label: 'Delete',
            icon: Trash2,
            action: handleDeleteClick,
            danger: true,
          },
        ]
  );

  function handleImageLoad() {
    imageLoading = false;
    requestAnimationFrame(() => {
      imageLoaded = true;
    });
  }

  function handleImageError() {
    imageLoading = false;
    imageLoadError = true;
  }

  function handleKeyDown(e: KeyboardEvent) {
    // Handle Enter or Space to open image
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleView();
    }
    // Handle context menu key (Shift+F10 or the dedicated menu key)
    else if (e.key === 'F10' && e.shiftKey) {
      e.preventDefault();
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      contextMenuPosition = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      showContextMenu = true;
    }
    // Handle Delete key
    else if (e.key === 'Delete' && !image.status.deleted_at && !isPendingDelete) {
      e.preventDefault();
      handleDeleteClick();
    }
  }
</script>

<div
  role="button"
  tabindex="0"
  class="image-card card bg-base-200 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer
         focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-base-100
         {isSelected
    ? 'ring-3 ring-primary ring-offset-2 ring-offset-base-100'
    : isRangePreview
      ? 'ring-2 ring-primary/40 ring-offset-2 ring-offset-base-100'
      : ''}
      {isDeletedOrExpired ? 'deleted-image-card' : ''}"
  onclick={handleView}
  oncontextmenu={handleContextMenu}
  onmouseenter={() => (isHovered = true)}
  onmouseleave={() => (isHovered = false)}
  onmousemove={handleMouseMove}
  onkeydown={handleKeyDown}
  aria-label="{image.filename} - {image.alt || 'No description'}"
>
  <!-- Image Preview -->
  <figure class="aspect-video bg-base-300 relative group">
    {#if image.status.uploaded}
      {#if image.status.is_encrypted}
        <!-- Encrypted image placeholder - styled like skeleton -->
        <div class="w-full h-full bg-base-200 flex items-center justify-center relative">
          <div class="absolute inset-0 bg-gradient-to-br from-base-200 to-base-300"></div>
          <div class="relative z-10 flex flex-col items-center justify-center gap-2 opacity-40">
            <Lock class="w-10 h-10" />
            <span class="text-xs font-medium">Encrypted</span>
          </div>
        </div>
      {:else}
        <!-- Skeleton loader -->
        {#if imageLoading && !imageLoadError}
          <div class="skeleton w-full h-full absolute inset-0"></div>
        {/if}

        <!-- Actual image -->
        <img
          src={getImageUrl(image, 'w256')}
          alt={image.alt || image.filename}
          class="actual-image w-full h-full object-cover transition-all duration-200 ease-out {imageLoaded
            ? 'opacity-100'
            : 'opacity-0'}"
          loading="lazy"
          decoding="async"
          onload={handleImageLoad}
          onerror={handleImageError}
        />
      {/if}
    {:else}
      <div class="w-full h-full flex items-center justify-center opacity-50">
        <span class="text-sm">{t(m.common_loading)}</span>
      </div>
    {/if}

    <!-- Selection Checkbox (shown on hover or when selected) -->
    {#if onToggleSelection && (isHovered || isSelected)}
      <div
        class="absolute top-2 left-2"
        in:fly={{ x: -6, y: -6, duration: 200, opacity: 0 }}
        out:fade={{ duration: 150 }}
      >
        <button
          class="w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all {isSelected
            ? 'bg-primary border-primary'
            : 'bg-base-100/80 border-base-content/30 hover:border-primary'}"
          onclick={handleSelectionToggle}
          aria-label={isSelected ? 'Deselect image' : 'Select image'}
        >
          {#if isSelected}
            <Check class="w-4 h-4 text-primary-content" />
          {/if}
        </button>
      </div>
    {/if}

    <!-- Favourite Star Button -->
    {#if isHovered || isFavourited}
      <button
        class="absolute top-2 right-2 btn btn-circle btn-sm {isFavourited
          ? 'btn-warning'
          : 'btn-ghost bg-base-100/80'} transition-all"
        in:fly={{ x: 6, y: -6, duration: 200, opacity: 0 }}
        out:fade={{ duration: 150 }}
        onclick={toggleFavourite}
        disabled={favouriteLoading}
        aria-label={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
      >
        {#if favouriteLoading}
          <span class="loading loading-spinner loading-xs"></span>
        {:else}
          <Star class="w-4 h-4 {isFavourited ? 'fill-current' : ''}" />
        {/if}
      </button>
    {/if}
  </figure>

  <!-- Info -->
  <div class="card-body p-4">
    <h3 class="card-title text-base truncate max-w-[80vw]" title={image.filename}>
      {image.filename}
    </h3>

    <div class="flex items-center gap-2 text-xs opacity-70">
      <span>{formatRelativeTime(image.created_at)}</span>
      {#if image.info.size_bytes}
        <span>•</span>
        <span>{formatBytes(image.info.size_bytes)}</span>
      {/if}
    </div>

    <!-- Status Badges -->
    {#if image.status.is_encrypted || isPendingRestore || isPendingDelete || image.status.deleted_at || image.expiration_date || !image.status.uploaded || imageLoadError || (image.license && image.license !== 'none')}
      <div class="flex flex-wrap gap-1 mt-2">
        {#if image.status.is_encrypted}
          <span class="badge badge-warning badge-sm gap-1">
            <Lock class="w-3 h-3" />
            Encrypted
          </span>
        {/if}

        {#if isPendingRestore}
          <span class="badge badge-info badge-sm gap-1">
            <Loader class="w-3 h-3 animate-spin" />
            Restoring
          </span>
        {:else if isPendingDelete || image.status.deleted_at}
          <button
            class="badge badge-error badge-sm gap-1 hover:badge-error hover:brightness-110 transition-all cursor-pointer"
            onclick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goto('/app/recycle-bin');
            }}
          >
            <Trash class="w-3 h-3" />
            {image.status.uploaded || isPendingDelete ? 'Pending Delete' : 'Deleted'}
          </button>
        {/if}

        {#if imageLoadError}
          <span class="badge badge-error badge-sm gap-1">
            <CircleAlert class="w-3 h-3" />
            Error Loading
          </span>
        {/if}

        {#if image.expiration_date && new Date(image.expiration_date) > new Date()}
          <span class="badge badge-warning badge-sm gap-1">
            <Clock class="w-3 h-3" />
            Expires in {formatExpiresIn(image.expiration_date)}
          </span>
        {/if}

        {#if image.expiration_date && new Date(image.expiration_date) < new Date()}
          <span class="badge badge-error badge-sm gap-1">
            <Bomb class="w-3 h-3" />
            Expired
          </span>
        {/if}

        {#if !image.status.uploaded}
          <span class="badge badge-info badge-sm gap-1">
            <Loader class="w-3 h-3 animate-spin" />
            Processing
          </span>
        {/if}

        {#if showDeletionInfo && getDaysUntilDeletion && (image.status.deleted_at || (image.expiration_date && new Date(image.expiration_date) <= new Date()))}
          {@const daysLeft = getDaysUntilDeletion(image)}
          <span class="badge badge-error badge-sm gap-1">
            <Clock class="w-3 h-3" />
            {#if daysLeft === 0}
              Queued for deletion
            {:else}
              {daysLeft}
              {daysLeft === 1 ? 'day' : 'days'} left
            {/if}
          </span>
        {/if}

        {#if image.license && image.license !== 'none'}
          {@const licenseInfo = LICENSES.find((l) => l.key === image.license)}
          <span class="badge badge-ghost badge-sm gap-1" title={licenseInfo?.name || image.license}>
            <Scale class="w-3 h-3" />
            {licenseInfo?.key.toUpperCase() || image.license}
          </span>
        {/if}
      </div>
    {/if}

    {#if (showAlbumBadge && image.album !== DEFAULT_ALBUM) || image.tags.length > 0}
      <div class="flex flex-wrap gap-1 mt-2">
        {#if showAlbumBadge && image.album !== DEFAULT_ALBUM}
          <span class="badge badge-neutral badge-sm gap-1" title="Album: {image.album}">
            <Album class="w-3 h-3" />
            {image.album}
          </span>
        {/if}
        {#each image.tags.slice(0, 3) as tag (tag)}
          <TagChip {tag} color={tagsMap.get(tag)?.color} />
        {/each}
        {#if image.tags.length > 3}
          <span class="badge badge-ghost badge-sm">+{image.tags.length - 3}</span>
        {/if}
      </div>
    {/if}
  </div>
</div>

<!-- Context Menu -->
<ContextMenu
  bind:isOpen={showContextMenu}
  items={contextMenuItems}
  position={contextMenuPosition}
/>

<!-- Edit Image Modal -->
<EditImageModal
  bind:isOpen={showEditModal}
  {image}
  onSave={handleEditSave}
  onCancel={handleEditCancel}
  suggestedTags={tagsStore.tagStrings}
/>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Image?"
  message="Are you sure you want to delete '{image.filename}'? This action cannot be undone."
  confirmLabel={t(m.common_delete)}
  cancelLabel={t(m.common_cancel)}
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>

<style>
  .image-card:hover .actual-image {
    transform: scale(1.02);
  }
  .image-card .actual-image {
    transition: all 0.35s ease-in-out;
  }
  .deleted-image-card .actual-image {
    filter: grayscale(0.2) blur(5px);
  }
  .deleted-image-card:hover .actual-image {
    filter: grayscale(0) blur(4px);
  }
</style>
