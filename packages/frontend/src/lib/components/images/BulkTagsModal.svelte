<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X } from 'lucide-svelte';
  import TagInput from '$lib/components/form/TagInput.svelte';
  import type { TagResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    tagsMap: Map<string, TagResource>;
    onApply: (tags: string[]) => Promise<void>;
    suggestedTags?: string[];
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), tagsMap: _tagsMap, onApply, suggestedTags = [] }: Props = $props();
  /* eslint-enable prefer-const */

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let applying = $state(false);
  let selectedTags = $state<string[]>([]);

  async function handleApply() {
    if (applying || selectedTags.length === 0) return;

    applying = true;
    try {
      await onApply(selectedTags);
      isOpen = false;
      selectedTags = [];
    } finally {
      applying = false;
    }
  }

  function handleCancel() {
    if (applying) return;
    isOpen = false;
    selectedTags = [];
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
        if (e.key === 'Escape' && isOpen && !applying) {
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

{#if isOpen}
  <!-- Backdrop -->
  <button
    class="fixed inset-0 bg-black/50 z-40 cursor-default"
    transition:fade={{ duration: 200 }}
    onclick={handleCancel}
    aria-label="Close modal"
    tabindex="-1"
  ></button>

  <!-- Modal -->
  <div
    bind:this={dialogRef}
    class="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none"
    role="dialog"
    aria-modal="true"
    aria-labelledby="bulk-tags-title"
    tabindex="-1"
    transition:fly={{ y: 20, duration: 200 }}
  >
    <div class="card bg-base-100 w-full max-w-lg shadow-2xl pointer-events-auto" role="document">
      <div class="card-body">
        <!-- Header -->
        <div class="flex items-center justify-between mb-4">
          <h2 id="bulk-tags-title" class="card-title">{t(m.images_bulk_add_tags)}</h2>
          <button
            class="btn btn-sm btn-circle btn-ghost"
            onclick={handleCancel}
            disabled={applying}
            aria-label="Close"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Form -->
        <div class="space-y-4">
          <div>
            <label for="tags-input" class="label">
              <span class="label-text">Select tags to apply to all selected images</span>
            </label>
            <TagInput
              bind:tags={selectedTags}
              label=""
              id="tags-input"
              placeholder="Type to add tags..."
              {suggestedTags}
              disabled={applying}
            />
            <p class="label">
              <span class="label-text-alt">
                These tags will be added to all selected images (existing tags will be preserved)
              </span>
            </p>
          </div>
        </div>

        <!-- Actions -->
        <div class="card-actions justify-end mt-6">
          <button class="btn btn-ghost" onclick={handleCancel} disabled={applying}> Cancel </button>
          <button
            class="btn btn-primary"
            onclick={handleApply}
            disabled={applying || selectedTags.length === 0}
          >
            {#if applying}
              <span class="loading loading-spinner loading-sm"></span>
              {t(m.images_bulk_applying)}
            {:else}
              {t(m.images_bulk_apply)}
            {/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
