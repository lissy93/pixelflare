<script lang="ts">
  import { goto, invalidate } from '$app/navigation';
  import { Tags, Plus } from 'lucide-svelte';
  import { createTag, updateTag, deleteTag } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import TagCard from '$lib/components/tags/TagCard.svelte';
  import TagModal from '$lib/components/tags/TagModal.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import type { TagResource } from '$shared/types';

  let { data } = $props();
  let tags = $state<TagResource[]>(data.tags);
  let showCreateModal = $state(false);
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let tagToEdit = $state<TagResource | null>(null);
  let tagToDelete = $state<TagResource | null>(null);

  $effect(() => {
    tags = data.tags;
  });

  function handleDeleteClick(tag: TagResource) {
    tagToDelete = tag;
    showDeleteDialog = true;
  }

  async function handleDeleteConfirm() {
    if (!tagToDelete) return;

    try {
      await deleteTag(tagToDelete.tag);
      toast.success(`Tag "${tagToDelete.tag}" deleted`);
      // Remove the tag from the list
      tags = tags.filter(t => t.tag !== tagToDelete?.tag);
      tagToDelete = null;
    } catch (err) {
      handleError(err, {
        operation: 'Delete tag',
        component: 'TagsPage'
      });
      toast.fromError(err);
    }
  }

  function handleDeleteCancel() {
    tagToDelete = null;
  }

  function handleView(tag: TagResource) {
    goto(`/app/tags/${tag.tag}`);
  }

  function handleEditClick(tag: TagResource) {
    tagToEdit = tag;
    showEditModal = true;
  }

  async function handleCreate(data: { tag: string; description?: string; color?: string }) {
    try {
      const newTag = await createTag(data);
      toast.success('Tag created successfully');
      // Add the new tag to the list
      tags = [...tags, { ...newTag, count: 0 }];
    } catch (err) {
      // Log the error once with context
      handleError(err, {
        operation: 'Create tag',
        component: 'TagsPage',
        tag: data.tag
      });
      // Show user-friendly toast
      toast.fromError(err);
      // Re-throw to signal modal that operation failed (prevents modal from closing)
      throw err;
    }
  }

  async function handleEdit(data: { tag: string; description?: string; color?: string }) {
    if (!tagToEdit) return;

    try {
      await updateTag(tagToEdit.tag, data);
      toast.success('Tag updated successfully');
      // Update the tag in the list
      tags = tags.map(t =>
        t.tag === tagToEdit?.tag
          ? { ...t, tag: data.tag, description: data.description, color: data.color }
          : t
      );
      tagToEdit = null;
    } catch (err) {
      handleError(err, {
        operation: 'Update tag',
        component: 'TagsPage'
      });
      toast.fromError(err);
      throw err;
    }
  }
</script>

<svelte:head>
  <title>Tags - PixelFlare CDN</title>
</svelte:head>

<div class="max-w-7xl mx-auto">
  <div class="mb-8 flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold mb-2 flex items-center gap-3">
        <Tags class="w-8 h-8" />
        Tags
      </h1>
      <p class="opacity-70">
        Organize and browse images by tags
      </p>
    </div>
    <button
      type="button"
      onclick={() => showCreateModal = true}
      class="btn btn-primary gap-2"
    >
      <Plus class="w-5 h-5" />
      Create Tag
    </button>
  </div>

  {#if tags.length === 0}
    <div class="card bg-base-200">
      <div class="card-body items-center text-center py-12">
        <Tags class="w-16 h-16 opacity-50 mb-4" />
        <h2 class="text-xl font-semibold mb-2">No tags yet</h2>
        <p class="opacity-70 mb-4">
          Tags will appear here when you add them to images
        </p>
        <a href="/app/upload" class="btn btn-primary">Upload Image</a>
      </div>
    </div>
  {:else}
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {#each tags as tag (tag.tag)}
        <TagCard
          {tag}
          onView={() => handleView(tag)}
          onEdit={() => handleEditClick(tag)}
          onDelete={() => handleDeleteClick(tag)}
        />
      {/each}
    </div>

    <div class="mt-6 text-center opacity-70">
      <p>{tags.length} {tags.length === 1 ? 'tag' : 'tags'} total</p>
    </div>
  {/if}
</div>

<!-- Create Tag Modal -->
<TagModal
  bind:isOpen={showCreateModal}
  mode="create"
  onClose={() => showCreateModal = false}
  onSubmit={handleCreate}
/>

<!-- Edit Tag Modal -->
{#if tagToEdit}
  <TagModal
    bind:isOpen={showEditModal}
    mode="edit"
    existingTag={tagToEdit}
    onClose={() => {
      showEditModal = false;
      tagToEdit = null;
    }}
    onSubmit={handleEdit}
  />
{/if}

<!-- Delete Confirmation Dialog -->
<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete Tag"
  message={tagToDelete ? `Delete tag "${tagToDelete.tag}"? This will remove the tag from all ${tagToDelete.count} image(s).` : ''}
  confirmLabel="Delete"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={handleDeleteConfirm}
  onCancel={handleDeleteCancel}
/>
