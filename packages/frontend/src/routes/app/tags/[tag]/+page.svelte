<script lang="ts">
  import { goto, invalidate } from '$app/navigation';
  import { ArrowLeft, Edit, Trash2 } from 'lucide-svelte';
  import { getTag, updateTag, deleteTag, listImages } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import ImageGrid from '$lib/components/images/ImageGrid.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import TagModal from '$lib/components/tags/TagModal.svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { getTagColorClass } from '$lib/constants/colors';
  import { PAGINATION } from '@pixflare/config';
  import { MAX_ITEMS_IN_MEMORY, enforceMemoryLimit, getMemoryWarning } from '$lib/utils/memory';
  import { mergeDeduped } from '$lib/utils/array-utils';
  import type { ImageResource, TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  const { data } = $props();
  let tag = $state('');
  let images = $state<ImageResource[]>([]);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let showEditModal = $state(false);
  let tagDetails = $state<TagResource | null>(null);

  $effect(() => {
    tag = data.tag;
    images = data.images;
    nextCursor = data.nextCursor;
    loadTagDetails();
  });

  const tagsMap = $derived(tagDetails ? new Map([[tagDetails.tag, tagDetails]]) : new Map());

  async function loadTagDetails() {
    try {
      tagDetails = await getTag(tag);
    } catch (err) {
      handleError(err, { operation: 'Load tag details', component: 'TagDetailPage', tag });
    }
  }

  // Reload function for bulk operations
  async function handleDataChange() {
    await invalidate(() => true);
  }

  async function handleLoadMore() {
    if (loadingMore || !nextCursor) return;

    const warning = getMemoryWarning(images.length);
    if (warning && images.length >= MAX_ITEMS_IN_MEMORY * 0.9) {
      toast.warn(warning);
    }

    if (images.length >= MAX_ITEMS_IN_MEMORY) {
      toast.warn(`Maximum of ${MAX_ITEMS_IN_MEMORY} images loaded. Use filters to narrow results.`);
      return;
    }

    loadingMore = true;
    try {
      const response = await listImages({
        tag,
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: nextCursor,
      });

      // Safely merge images, filtering out any duplicates
      const merged = mergeDeduped(images, response.data, (img) => img.id);
      const { items: limitedImages, limitReached } = enforceMemoryLimit(
        merged,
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
        component: 'TagDetailPage',
      });
      toast.fromError(err);
    } finally {
      loadingMore = false;
    }
  }

  async function handleEdit(data: { tag: string; description?: string; color?: string }) {
    try {
      await updateTag(tag, data);
      toast.success('Tag updated successfully');
      await loadTagDetails();
    } catch (err) {
      handleError(err, {
        operation: 'Update tag',
        component: 'TagDetailPage',
      });
      toast.fromError(err);
      throw err;
    }
  }

  async function handleDelete() {
    const confirmed = confirm(
      `Delete tag "${tag}"? This will remove the tag from all ${images.length} image(s).`
    );

    if (!confirmed) return;

    try {
      await deleteTag(tag);
      toast.success(`Tag "${tag}" deleted`);
      goto('/app/tags');
    } catch (err) {
      handleError(err, {
        operation: 'Delete tag',
        component: 'TagDetailPage',
      });
      toast.fromError(err);
    }
  }
</script>

<PageMeta route="tag" dynamic={{ tagName: tag }} ogContext={{ tagImages: images }} />

<div class="max-w-7xl mx-auto">
  <!-- Header -->
  <div class="mb-8">
    <div class="flex items-start gap-3 mb-4">
      <a href="/app/tags" class="btn btn-ghost btn-sm btn-circle">
        <ArrowLeft class="w-5 h-5" />
      </a>

      <div class="flex-1 min-w-0">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h1 class="text-3xl font-bold flex items-center gap-3">
            {#if tagDetails?.color}
              <span class="w-4 h-4 rounded {getTagColorClass(tagDetails.color)}" aria-hidden="true"
              ></span>
            {/if}
            {tag}
          </h1>

          <div class="flex gap-2">
            <button
              type="button"
              onclick={() => (showEditModal = true)}
              class="btn btn-primary btn-sm gap-2"
            >
              <Edit class="w-4 h-4" />
              Edit
            </button>

            <button type="button" onclick={handleDelete} class="btn btn-error btn-sm gap-2">
              <Trash2 class="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>

        {#if tagDetails?.description}
          <p class="text-base opacity-70 mb-2">{tagDetails.description}</p>
        {/if}

        <p class="opacity-70">
          {images.length}
          {images.length === 1 ? 'image' : 'images'} with this tag
        </p>
      </div>
    </div>
  </div>

  <!-- Images Grid -->
  <ImageGrid
    {images}
    {tagsMap}
    showAlbumBadge={true}
    emptyTitle={t(m.tags_noImagesWithTag)}
    emptyDescription="This tag exists but has no images associated with it"
    emptyActionText="Upload Image"
    emptyActionHref="/app/upload?tag={encodeURIComponent(tag)}"
    onDataChange={handleDataChange}
  />

  <!-- Pagination -->
  <Pagination
    hasMore={!!nextCursor}
    loading={loadingMore}
    onLoadMore={handleLoadMore}
    totalShown={images.length}
  />
</div>

<!-- Edit Tag Modal -->
{#if tagDetails}
  <TagModal
    bind:isOpen={showEditModal}
    mode="edit"
    existingTag={tagDetails}
    onClose={() => (showEditModal = false)}
    onSubmit={handleEdit}
  />
{/if}
