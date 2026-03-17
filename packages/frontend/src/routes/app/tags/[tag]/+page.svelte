<script lang="ts">
  import { goto, invalidate } from '$app/navigation';
  import { onMount } from 'svelte';
  import { ArrowLeft, Edit, Trash2 } from 'lucide-svelte';
  import { getTag, updateTag, deleteTag, listImages, listTags } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import ImagesViewContainer from '$lib/components/images/ImagesViewContainer.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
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
  let showDeleteDialog = $state(false);
  let tagDetails = $state<TagResource | null>(null);
  let tags = $state<TagResource[]>([]);
  let prefetchTriggered = $state(false);
  let searchMode = $state(false);

  $effect(() => {
    tag = data.tag;
    images = data.images;
    nextCursor = data.nextCursor;
    loadTagDetails();
  });

  $effect(() => {
    void images;
    prefetchTriggered = false;
  });

  onMount(() => {
    (async () => {
      try {
        const tagsRes = await listTags();
        tags = tagsRes.data;
      } catch (err) {
        handleError(err, {
          operation: 'Load tags',
          component: 'TagDetailPage',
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

  async function loadTagDetails() {
    try {
      tagDetails = await getTag(tag);
    } catch (err) {
      handleError(err, { operation: 'Load tag details', component: 'TagDetailPage', tag });
    }
  }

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
      toast.warn(t(m.images_maxImagesLoaded, { count: MAX_ITEMS_IN_MEMORY }));
      return;
    }

    loadingMore = true;
    try {
      const response = await listImages({
        tag,
        limit: PAGINATION.DEFAULT_LIMIT,
        cursor: nextCursor,
      });

      const merged = mergeDeduped(images, response.data, (img) => img.id);
      const { items: limitedImages, limitReached } = enforceMemoryLimit(
        merged,
        MAX_ITEMS_IN_MEMORY,
        false
      );

      images = limitedImages;
      nextCursor = limitReached ? null : response.next_cursor;

      if (limitReached) {
        toast.warn(t(m.images_displayingLastImages, { count: MAX_ITEMS_IN_MEMORY }));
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
      toast.success(t(m.toast_tag_updated));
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
    try {
      await deleteTag(tag);
      toast.success(t(m.toast_tag_deleted));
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

<div class="max-w-7xl mx-auto space-y-6">
  <!-- Header -->
  <div class="mb-2">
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
              {t(m.common_edit)}
            </button>

            <button
              type="button"
              onclick={() => (showDeleteDialog = true)}
              class="btn btn-error btn-sm gap-2"
            >
              <Trash2 class="w-4 h-4" />
              {t(m.common_delete)}
            </button>
          </div>
        </div>

        {#if tagDetails?.description}
          <p class="text-base opacity-70 mb-2">{tagDetails.description}</p>
        {/if}

        <p class="opacity-70">
          {tagDetails?.count ?? images.length}
          {(tagDetails?.count ?? images.length) === 1 ? t(m.images_image) : t(m.images_images)}
        </p>
      </div>
    </div>
  </div>

  <ImagesViewContainer
    bind:images
    bind:searchMode
    {tags}
    fixedTag={tag}
    showAlbumBadge={true}
    emptyStateTitle={t(m.tags_noImagesWithTag)}
    emptyStateDescription={t(m.tags_noImagesDescription)}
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

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.tags_delete_title)}
  message={t(m.tags_delete_message, { tag, count: images.length })}
  confirmLabel={t(m.common_delete)}
  variant="danger"
  onConfirm={handleDelete}
  onCancel={() => (showDeleteDialog = false)}
/>
