<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Input from '$lib/components/form/Input.svelte';
  import Textarea from '$lib/components/form/Textarea.svelte';
  import ColorSelector from '$lib/components/form/ColorSelector.svelte';
  import InlineAlert from '$lib/components/ui/InlineAlert.svelte';
  import type { TagResource } from '$shared/types';
  import type { AppError } from '$lib/utils/errors';

  interface Props {
    isOpen: boolean;
    mode: 'create' | 'edit';
    existingTag?: TagResource;
    onClose: () => void;
    onSubmit: (data: { tag: string; description?: string; color?: string }) => Promise<void>;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), mode, existingTag, onClose, onSubmit }: Props = $props();
  /* eslint-enable prefer-const */

  let tagName = $state(existingTag?.tag || '');
  let description = $state(existingTag?.description || '');
  let color = $state<string | null>(existingTag?.color || null);
  let submitting = $state(false);
  let errors = $state<{ [key: string]: string }>({});
  let serverError = $state<string | null>(null);

  // Reset form when tag changes or modal opens
  $effect(() => {
    if (isOpen) {
      if (mode === 'edit' && existingTag) {
        tagName = existingTag.tag;
        description = existingTag.description || '';
        color = existingTag.color || null;
      } else {
        tagName = '';
        description = '';
        color = null;
      }
      errors = {};
      serverError = null;
    }
  });

  function validateForm(): boolean {
    errors = {};
    let isValid = true;

    if (mode === 'create' && !tagName.trim()) {
      errors.tag = 'Tag name is required';
      isValid = false;
    }

    return isValid;
  }

  async function handleSubmit() {
    if (!validateForm()) return;

    submitting = true;
    serverError = null;
    try {
      await onSubmit({
        tag: tagName.trim(),
        description: description.trim() || undefined,
        color: color || undefined,
      });
      isOpen = false;
    } catch (err) {
      // Display error in modal
      const error = err as AppError;

      // Convert technical errors to user-friendly messages
      const errorMessage = error.message || '';
      const errorDetails = error.details ? JSON.stringify(error.details) : '';
      const combinedError = `${errorMessage} ${errorDetails}`.toLowerCase();

      if (
        combinedError.includes('unique constraint') ||
        combinedError.includes('sqlite_constraint') ||
        error.status === 409
      ) {
        serverError = 'A tag with this name already exists. Please choose a different name.';
      } else if (error.status === 400) {
        serverError = error.message || 'Invalid tag data. Please check your input.';
      } else if (error.status === 403) {
        serverError = 'You do not have permission to perform this action.';
      } else {
        serverError = error.message || 'An unexpected error occurred. Please try again.';
      }
    } finally {
      submitting = false;
    }
  }

  function handleClose() {
    if (!submitting) {
      isOpen = false;
      onClose();
    }
  }
</script>

<Modal bind:isOpen title={mode === 'create' ? 'Create New Tag' : 'Edit Tag'} onClose={handleClose}>
  {#snippet children()}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      class="space-y-5"
    >
      <!-- Server Error Alert -->
      {#if serverError}
        <InlineAlert type="error" message={serverError} />
      {/if}

      <!-- Tag Name -->
      <Input
        id="tag-name"
        label="Tag Name"
        bind:value={tagName}
        placeholder="summer-vacation"
        required
        disabled={submitting || mode === 'edit'}
        error={errors.tag}
        hint={mode === 'edit'
          ? 'Tag name cannot be changed'
          : 'Use lowercase letters, numbers, and hyphens'}
      />

      <!-- Description -->
      <Textarea
        id="tag-description"
        label="Description"
        bind:value={description}
        placeholder="Images from summer vacation"
        rows={2}
        disabled={submitting}
        hint="Optional short description of this tag"
      />

      <!-- Color -->
      <ColorSelector
        id="tag-color"
        label="Color (optional)"
        bind:value={color}
        disabled={submitting}
        hint="Choose a color to identify this tag"
      />
    </form>
  {/snippet}

  {#snippet actions()}
    <button
      type="button"
      onclick={handleClose}
      class="btn btn-ghost min-w-24 bg-base-200 hover:bg-base-300"
      disabled={submitting}
    >
      Cancel
    </button>
    <button
      type="submit"
      form="tag-form"
      class="btn btn-primary min-w-32"
      disabled={submitting}
      onclick={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      {#if submitting}
        <span class="loading loading-spinner loading-sm"></span>
        {mode === 'create' ? 'Creating...' : 'Saving...'}
      {:else}
        {mode === 'create' ? 'Create Tag' : 'Save Changes'}
      {/if}
    </button>
  {/snippet}
</Modal>
