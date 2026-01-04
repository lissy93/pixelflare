<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    onSave: (
      albumName: string,
      title: string,
      description: string,
      permission: 'public' | 'private'
    ) => Promise<void>;
  }

  // eslint-disable-next-line prefer-const
  let { isOpen = $bindable(), onSave }: Props = $props();

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let saving = $state(false);
  let albumName = $state('');
  let title = $state('');
  let description = $state('');
  let permission = $state<'public' | 'private'>('private');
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
      await onSave(albumName.trim(), title.trim(), description.trim(), permission);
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
    permission = 'private';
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
    aria-label={t(m.common_closeModal)}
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
          <h2 id="create-album-title" class="card-title">{t(m.albums_create_title)}</h2>
          <button
            class="btn btn-sm btn-circle btn-ghost"
            onclick={handleCancel}
            disabled={saving}
            aria-label={t(m.common_cancel)}
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Form -->
        <div class="space-y-4">
          <!-- Album Name (slug) -->
          <div class="form-control">
            <label for="album-name" class="label">
              <span class="label-text font-medium">{t(m.albums_slug_label)}</span>
            </label>
            <input
              id="album-name"
              type="text"
              bind:value={albumName}
              placeholder={t(m.albums_slug_placeholder)}
              class="input input-bordered w-full
                     focus:input-primary focus:outline-none transition-colors duration-200"
              disabled={saving}
              required
            />
            <p class="label">
              <span class="label-text-alt">
                {t(m.albums_slug_hint)}
              </span>
            </p>
          </div>

          <!-- Title -->
          <div class="form-control">
            <label for="album-title" class="label">
              <span class="label-text font-medium">{t(m.albums_title_label)}</span>
            </label>
            <input
              id="album-title"
              type="text"
              bind:value={title}
              placeholder={t(m.albums_title_placeholder)}
              class="input input-bordered w-full
                     focus:input-primary focus:outline-none transition-colors duration-200"
              disabled={saving}
              required
            />
          </div>

          <!-- Description -->
          <div class="form-control">
            <label for="album-description" class="label">
              <span class="label-text font-medium">{t(m.albums_description_label)}</span>
            </label>
            <textarea
              id="album-description"
              bind:value={description}
              placeholder={t(m.albums_description_placeholder)}
              class="textarea textarea-bordered w-full resize-none
                     focus:textarea-primary focus:outline-none transition-colors duration-200"
              rows="3"
              disabled={saving}
            ></textarea>
          </div>

          <!-- Permission -->
          <div class="form-control">
            <label for="album-permission" class="label">
              <span class="label-text font-medium">{t(m.albums_publicProfilePermission)}</span>
            </label>
            <select
              id="album-permission"
              bind:value={permission}
              class="select select-bordered w-full focus:select-primary focus:outline-none"
              disabled={saving}
            >
              <option value="private">{t(m.albums_visibilityPrivate)}</option>
              <option value="public">{t(m.albums_visibilityPublic)}</option>
            </select>
            <p class="label">
              <span class="label-text-alt">
                Controls whether this album appears on your public profile page
              </span>
            </p>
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
          <button class="btn btn-ghost" onclick={handleCancel} disabled={saving}>
            {t(m.common_cancel)}
          </button>
          <button
            class="btn btn-primary"
            onclick={handleSave}
            disabled={saving || !albumName.trim() || !title.trim()}
          >
            {#if saving}
              <span class="loading loading-spinner loading-sm"></span>
              {t(m.albums_creating)}
            {:else}
              {t(m.albums_create_button)}
            {/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
