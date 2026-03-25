<script lang="ts">
  import { goto } from '$app/navigation';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Tags, Plus } from 'lucide-svelte';
  import { createTag, updateTag, deleteTag } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import TagCard from '$lib/components/tags/TagCard.svelte';
  import TagModal from '$lib/components/tags/TagModal.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import type { TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { tagsStore } from '$lib/stores/library-state/tags.svelte';

  const { data } = $props();
  let tags = $state<TagResource[]>([]);
  let showCreateModal = $state(false);
  let showEditModal = $state(false);
  let showDeleteDialog = $state(false);
  let tagToEdit = $state<TagResource | null>(null);
  let tagToDelete = $state<TagResource | null>(null);

  $effect(() => {
    tags = data.tags;
    tagsStore.seed(data.tags);
  });

  const pageTitle = $derived.by(() => t(m.tags_title));
  const subtitle = $derived.by(() => t(m.tags_subtitle));
  const createTagBtn = $derived.by(() => t(m.tags_create));
  const emptyTitle = $derived.by(() => t(m.tags_empty));
  const deleteTitle = $derived.by(() => t(m.tags_delete_title));
  const deleteBtn = $derived.by(() => t(m.common_delete));
  const cancelBtn = $derived.by(() => t(m.common_cancel));

  function handleDeleteClick(tag: TagResource) {
    tagToDelete = tag;
    showDeleteDialog = true;
  }

  async function handleDeleteConfirm() {
    if (!tagToDelete) return;

    try {
      await deleteTag(tagToDelete.tag);
      toast.success(t(m.toast_tag_deleted));
      tags = tags.filter((t) => t.tag !== tagToDelete?.tag);
      tagToDelete = null;
      tagsStore.refresh();
    } catch (err) {
      handleError(err, {
        operation: 'Delete tag',
        component: 'TagsPage',
        toast: 'Failed to delete tag',
      });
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
      toast.success(t(m.toast_tag_created));
      tags = [...tags, { ...newTag, count: 0 }];
      tagsStore.refresh();
    } catch (err) {
      // Log the error once with context
      handleError(err, {
        operation: 'Create tag',
        component: 'TagsPage',
        meta: { tag: data.tag },
        toast: 'Failed to create tag',
      });
      // Re-throw to signal modal that operation failed (prevents modal from closing)
      throw err;
    }
  }

  async function handleEdit(data: { tag: string; description?: string; color?: string }) {
    if (!tagToEdit) return;

    try {
      await updateTag(tagToEdit.tag, data);
      toast.success(t(m.toast_tag_updated));
      tags = tags.map((t) =>
        t.tag === tagToEdit?.tag
          ? { ...t, tag: data.tag, description: data.description, color: data.color }
          : t
      );
      tagToEdit = null;
      tagsStore.refresh();
    } catch (err) {
      handleError(err, {
        operation: 'Update tag',
        component: 'TagsPage',
        toast: 'Failed to rename tag',
      });
      throw err;
    }
  }
</script>

<PageMeta route="tags" />

<div class="max-w-7xl mx-auto">
  <div class="mb-8 flex items-center justify-between">
    <div>
      <h1 class="text-3xl font-bold mb-2 flex items-center gap-3">
        <Tags class="w-8 h-8" />
        {pageTitle}
      </h1>
      <p class="opacity-70">{subtitle}</p>
    </div>
    <button type="button" onclick={() => (showCreateModal = true)} class="btn btn-primary gap-2">
      <Plus class="w-5 h-5" />
      {createTagBtn}
    </button>
  </div>

  {#if tags.length === 0}
    <EmptyState
      icon={Tags}
      title={emptyTitle}
      description={t(m.tags_emptyDescription)}
      actionText={createTagBtn}
      actionOnClick={() => (showCreateModal = true)}
      showCard={true}
    />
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
      <p>{t(m.tags_total, { count: tags.length })}</p>
    </div>
  {/if}
</div>

<!-- Create Tag Modal -->
<TagModal
  bind:isOpen={showCreateModal}
  mode="create"
  onClose={() => (showCreateModal = false)}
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
  title={deleteTitle}
  message={tagToDelete
    ? t(m.tags_delete_message, { tag: tagToDelete.tag, count: tagToDelete.count })
    : ''}
  confirmLabel={deleteBtn}
  cancelLabel={cancelBtn}
  variant="danger"
  onConfirm={handleDeleteConfirm}
  onCancel={handleDeleteCancel}
/>
