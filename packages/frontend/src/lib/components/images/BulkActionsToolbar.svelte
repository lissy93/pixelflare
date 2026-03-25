<script lang="ts">
  import { onMount } from 'svelte';
  import { Tags, Link, Trash2, X, CheckSquare, Download, Undo2, Trash } from 'lucide-svelte';
  import type { ImageResource, TagResource } from '$shared/types';
  import { updateImage, deleteImage, restoreImage, permanentlyDeleteImage } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { downloadImage, downloadImagesAsZip } from '$lib/utils/download';
  import toast from '$lib/components/ui/Toast';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import BulkTagsModal from '$lib/components/images/BulkTagsModal.svelte';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';
  import { t, m } from '$lib/utils/language';

  onMount(() => tagsStore.fetch());

  interface Props {
    selectedImages: ImageResource[];
    tagsMap: Map<string, TagResource>;
    onClearSelection: () => void;
    onSelectAll: () => void;
    totalCount: number;
    onDataChange?: () => void | Promise<void>;
    variant?: 'default' | 'recycle-bin';
  }

  const {
    selectedImages,
    tagsMap,
    onClearSelection,
    onSelectAll,
    totalCount,
    onDataChange,
    variant = 'default',
  }: Props = $props();

  let showDeleteDialog = $state(false);
  let showTagsModal = $state(false);
  let isDeleting = $state(false);
  let showPermanentDeleteDialog = $state(false);
  let isRestoring = $state(false);

  async function handleCopyUrls() {
    try {
      const urls = selectedImages.map((img) => img.urls.default).join('\n');
      await navigator.clipboard.writeText(urls);
      toast.success(
        `Copied ${selectedImages.length} URL${selectedImages.length > 1 ? 's' : ''} to clipboard`
      );
    } catch (err) {
      handleError(err, {
        operation: 'Copy URLs',
        component: 'BulkActionsToolbar',
      });
      toast.error('Failed to copy URLs');
    }
  }

  async function handleDownload() {
    try {
      if (selectedImages.length === 1) {
        // Single image: direct download
        const img = selectedImages[0];
        await downloadImage(img.urls.default, img.filename);
        toast.success('Download started');
      } else {
        // Multiple images: zip download
        const images = selectedImages.map((img) => ({
          url: img.urls.default,
          filename: img.filename,
        }));
        const zipName = `images-${new Date().toISOString().split('T')[0]}.zip`;
        await downloadImagesAsZip(images, zipName);
        toast.success(`Downloaded ${selectedImages.length} images as ZIP`);
      }
    } catch (err) {
      handleError(err, {
        operation: 'Download images',
        component: 'BulkActionsToolbar',
      });
      toast.error('Failed to download images');
    }
  }

  function handleApplyTagsClick() {
    showTagsModal = true;
  }

  async function handleApplyTags(tags: string[]) {
    try {
      // Apply tags to all selected images
      const promises = selectedImages.map((img) =>
        updateImage(img.id, { tags: [...new Set([...img.tags, ...tags])] })
      );

      await Promise.all(promises);

      // Reload data (works for all pages via callback)
      if (onDataChange) {
        await onDataChange();
      }

      toast.success(
        `Applied tags to ${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''}`
      );

      // Clear selection after data is reloaded
      onClearSelection();
    } catch (err) {
      handleError(err, {
        operation: 'Apply tags',
        component: 'BulkActionsToolbar',
        toast: 'Failed to apply tags',
      });
    }
  }

  function handleDeleteClick() {
    showDeleteDialog = true;
  }

  async function confirmDelete() {
    isDeleting = true;
    try {
      // Delete all selected images
      const promises = selectedImages.map((img) => deleteImage(img.id));
      await Promise.all(promises);

      // Reload data (works for all pages via callback)
      if (onDataChange) {
        await onDataChange();
      }

      toast.success(
        `Deleted ${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''}`
      );

      // Clear selection after data is reloaded
      onClearSelection();
    } catch (err) {
      handleError(err, {
        operation: 'Delete images',
        component: 'BulkActionsToolbar',
        toast: 'Failed to delete images',
      });
    } finally {
      isDeleting = false;
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }

  async function handleRestore() {
    isRestoring = true;
    try {
      await Promise.all(selectedImages.map((img) => restoreImage(img.id)));
      if (onDataChange) await onDataChange();
      toast.success(
        `Restored ${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''}`
      );
      onClearSelection();
    } catch (err) {
      handleError(err, {
        operation: 'Restore images',
        component: 'BulkActionsToolbar',
        toast: 'Failed to restore images',
      });
    } finally {
      isRestoring = false;
    }
  }

  async function confirmPermanentDelete() {
    isDeleting = true;
    try {
      await Promise.all(selectedImages.map((img) => permanentlyDeleteImage(img.id)));
      if (onDataChange) await onDataChange();
      toast.success(
        `Permanently deleted ${selectedImages.length} image${selectedImages.length > 1 ? 's' : ''}`
      );
      onClearSelection();
    } catch (err) {
      handleError(err, {
        operation: 'Permanently delete images',
        component: 'BulkActionsToolbar',
        toast: 'Failed to permanently delete images',
      });
    } finally {
      isDeleting = false;
      showPermanentDeleteDialog = false;
    }
  }

  const allSelected = $derived(selectedImages.length === totalCount);
</script>

<div class="sticky top-0 z-10 bg-base-200 border border-base-300 rounded-lg p-4 shadow-lg">
  <div class="flex items-center justify-between gap-4">
    <!-- Selection Info -->
    <div class="flex items-center gap-3">
      <span class="text-sm font-medium">
        {selectedImages.length} selected
      </span>

      <button class="btn btn-sm gap-2" onclick={allSelected ? onClearSelection : onSelectAll}>
        <CheckSquare class="w-4 h-4" />
        {allSelected ? 'Deselect All' : `Select All (${totalCount})`}
      </button>
    </div>

    <!-- Actions -->
    <div class="flex items-center gap-2">
      {#if variant === 'recycle-bin'}
        <button class="btn btn-sm btn-success gap-2" onclick={handleRestore} disabled={isRestoring}>
          <Undo2 class="w-4 h-4" />
          Restore
        </button>
        <button
          class="btn btn-sm btn-error gap-2"
          onclick={() => (showPermanentDeleteDialog = true)}
          disabled={isDeleting}
        >
          <Trash class="w-4 h-4" />
          Permanently Delete
        </button>
      {:else}
        <button class="btn btn-sm btn-primary gap-2" onclick={handleCopyUrls}>
          <Link class="w-4 h-4" />
          Copy URLs
        </button>
        <button class="btn btn-sm btn-accent gap-2" onclick={handleDownload}>
          <Download class="w-4 h-4" />
          Download
        </button>
        <button class="btn btn-sm btn-info gap-2" onclick={handleApplyTagsClick}>
          <Tags class="w-4 h-4" />
          Apply Tags
        </button>
        <button
          class="btn btn-sm btn-error gap-2"
          onclick={handleDeleteClick}
          disabled={isDeleting}
        >
          <Trash2 class="w-4 h-4" />
          {t(m.images_bulk_delete)}
        </button>
      {/if}

      <button
        class="btn btn-sm btn-circle btn-ghost"
        onclick={onClearSelection}
        aria-label={t(m.bulk_clearSelection)}
      >
        <X class="w-4 h-4" />
      </button>
    </div>
  </div>
</div>

<!-- Bulk Tags Modal -->
<BulkTagsModal
  bind:isOpen={showTagsModal}
  {tagsMap}
  onApply={handleApplyTags}
  suggestedTags={tagsStore.tagStrings}
/>

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.bulk_deleteImages, {
    count: selectedImages.length,
    plural: selectedImages.length > 1 ? 's' : '',
  })}
  message={t(m.images_bulk_confirm, {
    imageText: `${selectedImages.length} selected ${selectedImages.length === 1 ? 'image' : 'images'}`,
  })}
  confirmLabel={t(m.common_delete)}
  cancelLabel={t(m.common_cancel)}
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>

<!-- Permanent Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showPermanentDeleteDialog}
  title={t(m.bulk_permanentDeleteImages, {
    count: selectedImages.length,
    plural: selectedImages.length > 1 ? 's' : '',
  })}
  message={t(m.bulk_permanentDeleteMessage, {
    count: selectedImages.length,
    imageText: selectedImages.length === 1 ? 'image' : 'images',
  })}
  confirmLabel={t(m.recycleBin_permanentDelete)}
  cancelLabel={t(m.common_cancel)}
  variant="danger"
  onConfirm={confirmPermanentDelete}
  onCancel={() => (showPermanentDeleteDialog = false)}
/>
