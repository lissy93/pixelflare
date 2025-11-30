<script lang="ts">
  import { Image as ImageIcon } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import BulkActionsToolbar from '$lib/components/images/BulkActionsToolbar.svelte';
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

  // Multi-select state
  let selectedImageIds = $state<Set<string>>(new Set());
  let lastSelectedIndex = $state<number | null>(null);
  let rangePreview = $state<Set<string>>(new Set());

  function toggleSelection(imageId: string, shiftKey: boolean = false, ctrlKey: boolean = false) {
    const currentIndex = images.findIndex((img) => img.id === imageId);

    if (shiftKey && lastSelectedIndex !== null && currentIndex !== -1) {
      // Shift-select: select all images between last selected and current
      const newSelection = new Set(selectedImageIds);
      const start = Math.min(lastSelectedIndex, currentIndex);
      const end = Math.max(lastSelectedIndex, currentIndex);

      for (let i = start; i <= end; i++) {
        newSelection.add(images[i].id);
      }

      selectedImageIds = newSelection;
      rangePreview = new Set();
    } else if (ctrlKey || shiftKey) {
      // Ctrl/Cmd-click: toggle without losing other selections
      const newSelection = new Set(selectedImageIds);
      if (newSelection.has(imageId)) {
        newSelection.delete(imageId);
      } else {
        newSelection.add(imageId);
        lastSelectedIndex = currentIndex;
      }
      selectedImageIds = newSelection;
    } else {
      // Regular toggle
      const newSelection = new Set(selectedImageIds);
      if (newSelection.has(imageId)) {
        newSelection.delete(imageId);
        lastSelectedIndex = null;
      } else {
        newSelection.add(imageId);
        lastSelectedIndex = currentIndex;
      }
      selectedImageIds = newSelection;
    }
  }

  function updateRangePreview(imageId: string, shiftKey: boolean) {
    if (!shiftKey || lastSelectedIndex === null) {
      rangePreview = new Set();
      return;
    }

    const currentIndex = images.findIndex((img) => img.id === imageId);
    if (currentIndex === -1) return;

    const preview = new Set<string>();
    const start = Math.min(lastSelectedIndex, currentIndex);
    const end = Math.max(lastSelectedIndex, currentIndex);

    for (let i = start; i <= end; i++) {
      if (!selectedImageIds.has(images[i].id)) {
        preview.add(images[i].id);
      }
    }

    rangePreview = preview;
  }

  function clearSelection() {
    selectedImageIds = new Set();
    lastSelectedIndex = null;
    rangePreview = new Set();
  }

  function selectAll() {
    selectedImageIds = new Set(images.map((img) => img.id));
  }

  // Get selected images
  const selectedImages = $derived(images.filter((img) => selectedImageIds.has(img.id)));

  // Clear selections for images that no longer exist
  $effect(() => {
    const imageIds = new Set(images.map((img) => img.id));
    const currentSelections = selectedImageIds;
    let hasChanges = false;

    for (const id of currentSelections) {
      if (!imageIds.has(id)) {
        hasChanges = true;
        break;
      }
    }

    if (hasChanges) {
      const newSelection = new Set<string>();
      for (const id of currentSelections) {
        if (imageIds.has(id)) {
          newSelection.add(id);
        }
      }
      selectedImageIds = newSelection;
    }
  });

  // Keyboard shortcuts
  $effect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd+A to select all
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && images.length > 0) {
        e.preventDefault();
        selectAll();
      }
      // Escape to clear selection
      if (e.key === 'Escape' && selectedImageIds.size > 0) {
        e.preventDefault();
        clearSelection();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });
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
    <!-- Bulk Actions Toolbar -->
    {#if selectedImageIds.size > 0}
      <BulkActionsToolbar
        {selectedImages}
        {tagsMap}
        {onDataChange}
        {variant}
        onClearSelection={clearSelection}
        onSelectAll={selectAll}
        totalCount={images.length}
      />
    {/if}

    <!-- Image Grid -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {#each images as image (image.id)}
        <ImageCard
          {image}
          {tagsMap}
          {showAlbumBadge}
          isSelected={selectedImageIds.has(image.id)}
          isRangePreview={rangePreview.has(image.id)}
          onToggleSelection={(shiftKey, ctrlKey) => toggleSelection(image.id, shiftKey, ctrlKey)}
          onHover={(shiftKey) => updateRangePreview(image.id, shiftKey)}
          onFavouriteChange={onDataChange}
          {onPermanentDelete}
          {showDeletionInfo}
          {getDaysUntilDeletion}
        />
      {/each}
    </div>
  </div>
{/if}
