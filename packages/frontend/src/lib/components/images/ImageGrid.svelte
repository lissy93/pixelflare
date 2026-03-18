<script lang="ts">
  import { Image as ImageIcon } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import BulkActionsToolbar from '$lib/components/images/BulkActionsToolbar.svelte';
  import { createSelectionManager } from '$lib/utils/selection.svelte';
  import type { ImageResource, TagResource } from '$shared/types';

  interface Props {
    images: ImageResource[];
    loading?: boolean;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyActionText?: string;
    emptyActionHref?: string;
    tagsMap?: Map<string, TagResource>;
    showAlbumBadge?: boolean;
    onDataChange?: (imageId?: string, isFavourited?: boolean) => void | Promise<void>;
    onPermanentDelete?: (image: ImageResource) => void;
    showDeletionInfo?: boolean;
    getDaysUntilDeletion?: (image: ImageResource) => number;
    variant?: 'default' | 'recycle-bin';
  }

  const {
    images,
    loading = false,
    emptyTitle = 'No images found',
    emptyDescription = 'Upload your first image to get started',
    emptyActionText = 'Upload Image',
    emptyActionHref = '/app/upload',
    tagsMap = new Map(),
    showAlbumBadge = false,
    onDataChange,
    onPermanentDelete,
    showDeletionInfo = false,
    getDaysUntilDeletion,
    variant = 'default',
  }: Props = $props();

  const selection = createSelectionManager(() => images);
</script>

{#if loading}
  <LoadingSpinner />
{:else if images.length === 0}
  <EmptyState
    icon={ImageIcon}
    title={emptyTitle}
    description={emptyDescription}
    actionText={emptyActionText}
    actionHref={emptyActionHref}
  />
{:else}
  <div class="space-y-4">
    {#if selection.selectedIds.size > 0}
      <BulkActionsToolbar
        selectedImages={selection.selectedItems}
        {tagsMap}
        {onDataChange}
        {variant}
        onClearSelection={selection.clearSelection}
        onSelectAll={selection.selectAll}
        totalCount={images.length}
      />
    {/if}

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {#each images as image (image.id)}
        <ImageCard
          {image}
          {tagsMap}
          {showAlbumBadge}
          isSelected={selection.selectedIds.has(image.id)}
          isRangePreview={selection.rangePreview.has(image.id)}
          onToggleSelection={(shiftKey, ctrlKey) =>
            selection.toggleSelection(image.id, shiftKey, ctrlKey)}
          onHover={(shiftKey) => selection.updateRangePreview(image.id, shiftKey)}
          onFavouriteChange={onDataChange}
          {onPermanentDelete}
          {showDeletionInfo}
          {getDaysUntilDeletion}
        />
      {/each}
    </div>
  </div>
{/if}
