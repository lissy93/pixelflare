<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X } from 'lucide-svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';
  import { VISIBILITY_OPTIONS, type VisibilityKey } from '$lib/constants/visibility';

  interface Props {
    isOpen: boolean;
    image: ImageResource | null;
    onSave: (data: {
      tags: string[];
      alt: string;
      visibility: 'public' | 'private' | 'unlisted';
    }) => Promise<void>;
    onCancel: () => void;
    suggestedTags?: string[];
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), image, onSave, onCancel, suggestedTags = [] }: Props = $props();
  /* eslint-enable prefer-const */

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let saving = $state(false);

  // Local state for form
  let editTags = $state<string[]>([]);
  let editAlt = $state('');
  let editVisibility = $state<VisibilityKey>('public');

  // Initialize form when image changes
  $effect(() => {
    if (image && isOpen) {
      editTags = [...image.tags];
      editAlt = image.alt || '';
      editVisibility = image.visibility as VisibilityKey;
    }
  });

  async function handleSave() {
    if (!image || saving) return;

    saving = true;
    try {
      await onSave({ tags: editTags, alt: editAlt, visibility: editVisibility });
      isOpen = false;
    } finally {
      saving = false;
    }
  }

  function handleCancel() {
    if (saving) return;
    isOpen = false;
    onCancel();
  }

  // Handle escape key and focus management
  $effect(() => {
    if (isOpen) {
      previousActiveElement = document.activeElement;

      if (dialogRef) {
        dialogRef.focus();
      }

      document.body.style.overflow = 'hidden';

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen && !saving) {
          e.preventDefault();
          handleCancel();
        }
      };

      window.addEventListener('keydown', handleEscape);

      return () => {
        window.removeEventListener('keydown', handleEscape);
        document.body.style.overflow = '';

        if (previousActiveElement instanceof HTMLElement) {
          previousActiveElement.focus();
        }
      };
    }
  });
</script>

{#if isOpen && image}
  <div
    class="modal modal-open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="edit-dialog-title"
    transition:fade={{ duration: 200 }}
  >
    <!-- Backdrop -->
    <div
      role="presentation"
      class="modal-backdrop bg-black/50"
      onclick={handleCancel}
      onkeydown={(e) => {
        if (e.key === 'Escape') handleCancel();
      }}
      transition:fade={{ duration: 200 }}
    ></div>

    <!-- Dialog Content -->
    <div
      bind:this={dialogRef}
      tabindex="-1"
      class="modal-box w-full max-w-none m-0 rounded-none absolute top-0 md:relative md:max-w-2xl md:rounded-2xl"
      transition:fly={{ y: -50, duration: 200, opacity: 0 }}
    >
      <!-- Header -->
      <div class="flex items-start justify-between mb-6">
        <div class="flex-1 min-w-0">
          <h3 id="edit-dialog-title" class="text-lg font-bold mb-1">{t(m.images_edit_title)}</h3>
          <p class="text-sm opacity-70 truncate">{image.filename}</p>
        </div>
        <button
          type="button"
          onclick={handleCancel}
          disabled={saving}
          class="btn btn-ghost btn-sm btn-circle flex-shrink-0"
          aria-label="Close dialog"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Form -->
      <form
        onsubmit={(e) => {
          e.preventDefault();
          handleSave();
        }}
        class="space-y-6"
      >
        <!-- Read-only fields -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="form-control">
            <label for="edit-album" class="label">
              <span class="label-text font-medium">Album</span>
            </label>
            <input
              id="edit-album"
              type="text"
              value={image.album}
              readonly
              disabled
              class="input input-bordered opacity-50 cursor-not-allowed"
            />
          </div>

          <div class="form-control">
            <label for="edit-filename" class="label">
              <span class="label-text font-medium">{t(m.images_edit_filename)}</span>
            </label>
            <input
              id="edit-filename"
              type="text"
              value={image.filename}
              readonly
              disabled
              class="input input-bordered opacity-50 cursor-not-allowed"
            />
          </div>
        </div>

        <!-- Editable Alt Text -->
        <div class="form-control w-full">
          <label for="edit-alt" class="label">
            <span class="label-text font-medium">Alt Text / Description</span>
          </label>
          <textarea
            id="edit-alt"
            bind:value={editAlt}
            disabled={saving}
            placeholder="Describe this image for accessibility"
            class="textarea textarea-bordered w-full h-20 resize-none
                   focus:textarea-primary focus:outline-none transition-colors duration-200"
            maxlength="500"
          ></textarea>
          <label for="edit-alt" class="label">
            <span class="label-text-alt opacity-70">
              {editAlt.length}/500 characters
            </span>
          </label>
        </div>

        <!-- Editable Tags -->
        <TagInput
          bind:tags={editTags}
          label="Tags"
          id="edit-tags"
          placeholder="Add tags (press Enter or comma)"
          hint="Tags help organize and categorize your images"
          {suggestedTags}
          disabled={saving}
        />

        <!-- Visibility -->
        <div class="form-control w-full">
          <label for="edit-visibility" class="label">
            <span class="label-text font-medium">Visibility</span>
          </label>
          <select
            id="edit-visibility"
            bind:value={editVisibility}
            disabled={saving}
            class="select select-bordered w-full focus:select-primary focus:outline-none"
          >
            {#each VISIBILITY_OPTIONS as visibilityOption}
              <option value={visibilityOption.key}>{visibilityOption.name}</option>
            {/each}
          </select>
          <label for="edit-visibility" class="label">
            <span class="label-text-alt opacity-70 whitespace-normal">
              Public (show in "all images"), Unlisted (in album if album is public), or Private
              (never on profile)
            </span>
          </label>
        </div>

        <!-- Actions -->
        <div class="modal-action mt-8">
          <button
            type="button"
            onclick={handleCancel}
            disabled={saving}
            class="btn btn-ghost min-w-24"
          >
            Cancel
          </button>
          <button type="submit" disabled={saving} class="btn btn-primary min-w-24">
            {#if saving}
              <span class="loading loading-spinner loading-sm"></span>
              {t(m.images_edit_saving)}
            {:else}
              {t(m.images_edit_save)}
            {/if}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
