<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X } from 'lucide-svelte';

  interface Props {
    isOpen: boolean;
    onSave: (albumName: string, title: string, description: string) => Promise<void>;
  }

  let {
    isOpen = $bindable(),
    onSave
  }: Props = $props();

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let saving = $state(false);
  let albumName = $state('');
  let title = $state('');
  let description = $state('');
  let error = $state('');

  async function handleSave() {
    if (saving || !albumName.trim() || !title.trim()) {
      error = 'Album name and title are required';
      return;
    }

    // Validate album name (lowercase, letters, numbers, hyphens, underscores)
    const albumNameRegex = /^[a-z0-9_-]+$/;
    if (!albumNameRegex.test(albumName)) {
      error = 'Album name must contain only lowercase letters, numbers, hyphens, and underscores';
      return;
    }

    saving = true;
    error = '';
    try {
      await onSave(albumName.trim(), title.trim(), description.trim());
      isOpen = false;
      resetForm();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to create album';
    } finally {
      saving = false;
    }
  }

  function handleCancel() {
    if (saving) return;
    isOpen = false;
    resetForm();
  }

  function resetForm() {
    albumName = '';
    title = '';
    description = '';
    error = '';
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
    aria-labelledby="create-album-title"
    tabindex="-1"
    transition:fly={{ y: 20, duration: 200 }}
  >
    <div class="card bg-base-100 w-full max-w-lg shadow-2xl pointer-events-auto" role="document">
      <div class="card-body">
        <!-- Header -->
        <div class="flex items-center justify-between mb-4">
          <h2 id="create-album-title" class="card-title">Create New Album</h2>
          <button
            class="btn btn-sm btn-circle btn-ghost"
            onclick={handleCancel}
            disabled={saving}
            aria-label="Close"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Form -->
        <div class="space-y-4">
          <!-- Album Name (slug) -->
          <div class="form-control">
            <label for="album-name" class="label">
              <span class="label-text font-medium">Album Slug</span>
            </label>
            <input
              id="album-name"
              type="text"
              bind:value={albumName}
              placeholder="my-album"
              class="input input-bordered w-full
                     focus:input-primary focus:outline-none transition-colors duration-200"
              disabled={saving}
              required
            />
            <p class="label">
              <span class="label-text-alt">
                Lowercase letters, numbers, hyphens, and underscores only
              </span>
            </p>
          </div>

          <!-- Title -->
          <div class="form-control">
            <label for="album-title" class="label">
              <span class="label-text font-medium">Title</span>
            </label>
            <input
              id="album-title"
              type="text"
              bind:value={title}
              placeholder="My Album"
              class="input input-bordered w-full
                     focus:input-primary focus:outline-none transition-colors duration-200"
              disabled={saving}
              required
            />
          </div>

          <!-- Description -->
          <div class="form-control">
            <label for="album-description" class="label">
              <span class="label-text font-medium">Description (optional)</span>
            </label>
            <textarea
              id="album-description"
              bind:value={description}
              placeholder="A collection of photos from my vacation"
              class="textarea textarea-bordered w-full resize-none
                     focus:textarea-primary focus:outline-none transition-colors duration-200"
              rows="3"
              disabled={saving}
            ></textarea>
          </div>

          <!-- Error Message -->
          {#if error}
            <div class="alert alert-error">
              <span>{error}</span>
            </div>
          {/if}
        </div>

        <!-- Actions -->
        <div class="card-actions justify-end mt-6">
          <button
            class="btn btn-ghost"
            onclick={handleCancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            class="btn btn-primary"
            onclick={handleSave}
            disabled={saving || !albumName.trim() || !title.trim()}
          >
            {#if saving}
              <span class="loading loading-spinner loading-sm"></span>
              Creating...
            {:else}
              Create Album
            {/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
