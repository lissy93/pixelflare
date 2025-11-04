<script lang="ts">
  import { goto, invalidate } from '$app/navigation';
  import { Tag, ArrowLeft, Trash2, Edit } from 'lucide-svelte';
  import { getTag, updateTag, deleteTag } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import ImageCard from '$lib/components/images/ImageCard.svelte';
  import TagModal from '$lib/components/tags/TagModal.svelte';
  import { getTagColorClass } from '$lib/constants/colors';
  import type { ImageResource, TagResource } from '$shared/types';

  let { data } = $props();
  let tag = $state(data.tag);
  let images = $state<ImageResource[]>(data.images);
  let showEditModal = $state(false);
  let tagDetails = $state<TagResource | null>(null);

  $effect(() => {
    tag = data.tag;
    images = data.images;
    loadTagDetails();
  });

  async function loadTagDetails() {
    try {
      tagDetails = await getTag(tag);
    } catch (err) {
      handleError(err, { operation: 'Load tag details', component: 'TagDetailPage', tag });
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
        component: 'TagDetailPage'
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
        component: 'TagDetailPage'
      });
      toast.fromError(err);
    }
  }
</script>

<svelte:head>
  <title>{tag} - Tags - PixelFlare CDN</title>
</svelte:head>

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
              <span class="w-4 h-4 rounded {getTagColorClass(tagDetails.color)}" aria-hidden="true"></span>
            {/if}
            {tag}
          </h1>

          <div class="flex gap-2">
            <button
              type="button"
              onclick={() => showEditModal = true}
              class="btn btn-primary btn-sm gap-2"
            >
              <Edit class="w-4 h-4" />
              Edit
            </button>

            <button
              type="button"
              onclick={handleDelete}
              class="btn btn-error btn-sm gap-2"
            >
              <Trash2 class="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>

        {#if tagDetails?.description}
          <p class="text-base opacity-70 mb-2">{tagDetails.description}</p>
        {/if}

        <p class="opacity-70">
          {images.length} {images.length === 1 ? 'image' : 'images'} with this tag
        </p>
      </div>
    </div>
  </div>

  <!-- Images Grid -->
  {#if images.length === 0}
    <div class="card bg-base-200">
      <div class="card-body items-center text-center py-12">
        <Tag class="w-16 h-16 opacity-50 mb-4" />
        <h2 class="text-xl font-semibold mb-2">No images with this tag</h2>
        <p class="opacity-70 mb-4">
          This tag exists but has no images associated with it
        </p>
        <div class="flex gap-2">
          <a href="/app/tags" class="btn btn-ghost">Back to Tags</a>
          <a href="/app/upload" class="btn btn-primary">Upload Image</a>
        </div>
      </div>
    </div>
  {:else}
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {#each images as image (image.id)}
        <ImageCard {image} />
      {/each}
    </div>
  {/if}
</div>

<!-- Edit Tag Modal -->
{#if tagDetails}
  <TagModal
    bind:isOpen={showEditModal}
    mode="edit"
    existingTag={tagDetails}
    onClose={() => showEditModal = false}
    onSubmit={handleEdit}
  />
{/if}
