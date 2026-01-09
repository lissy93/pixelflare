<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, CircleAlert } from 'lucide-svelte';
  import type { ImageResource } from '$shared/types';
  import AlbumDropdown from '$lib/components/upload/AlbumDropdown.svelte';
  import { listAlbums, updateImage } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import { onMount } from 'svelte';

  interface Props {
    isOpen: boolean;
    image: ImageResource | null;
    currentAlbum: string;
    onSuccess: (newAlbum: string) => void;
    onCancel: () => void;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), image, currentAlbum, onSuccess, onCancel }: Props = $props();
  /* eslint-enable prefer-const */

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let moving = $state(false);
  let albums = $state<string[]>([]);
  let selectedAlbum = $state('');

  // Initialize selected album to current
  $effect(() => {
    if (isOpen && currentAlbum) {
      selectedAlbum = currentAlbum;
    }
  });

  // Load albums on mount
  onMount(async () => {
    try {
      const response = await listAlbums();
      albums = response.data.map((a) => a.album);
    } catch (err) {
      handleError(err, {
        operation: 'Load albums',
        component: 'MoveImageModal',
      });
    }
  });

  async function handleMove() {
    if (!image || moving || selectedAlbum === currentAlbum) return;

    moving = true;
    try {
      await updateImage(image.id, { album: selectedAlbum });
      toast.success(`Image moved to "${selectedAlbum}" album`);
      isOpen = false;
      onSuccess(selectedAlbum); // Pass the new album to parent
    } catch (err) {
      handleError(err, {
        operation: 'Move image',
        component: 'MoveImageModal',
      });
      toast.fromError(err);
    } finally {
      moving = false;
    }
  }

  function handleCancel() {
    if (moving) return;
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
        if (e.key === 'Escape' && isOpen && !moving) {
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
    aria-labelledby="move-dialog-title"
    transition:fade={{ duration: 200 }}
  >
    <div
      bind:this={dialogRef}
      class="modal-box overflow-hidden max-w-2xl"
      role="document"
      tabindex="-1"
      transition:fly={{ y: -20, duration: 300 }}
    >
      <!-- Header -->
      <div class="flex items-center justify-between mb-4">
        <h3 id="move-dialog-title" class="text-xl font-semibold">Move Image</h3>
        <button
          type="button"
          class="btn btn-sm btn-circle btn-ghost"
          onclick={handleCancel}
          disabled={moving}
          aria-label="Close dialog"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Current Image Info -->
      <div class="mb-6">
        <p class="text-sm text-base-content/70 mb-2">Image:</p>
        <div class="flex items-center gap-4 p-3 bg-base-200 rounded-lg">
          <div class="avatar">
            <div class="w-16 h-16 rounded">
              <img
                src={image.urls.variants['thumbnail'] || image.urls.default}
                alt={image.alt || image.filename}
              />
            </div>
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-medium truncate">{image.filename}</p>
            <p class="text-sm text-base-content/60">
              Currently in: <span class="font-medium">{currentAlbum}</span>
            </p>
          </div>
        </div>
      </div>

      <!-- Album Selection -->
      <div class="mb-6">
        <AlbumDropdown {albums} bind:selectedAlbum disabled={moving} />
      </div>

      <!-- Warning Message -->
      <div class="alert alert-warning mb-6">
        <CircleAlert class="w-5 h-5 flex-shrink-0" />
        <div class="text-sm">
          <p class="font-medium mb-1">Important: URL will change</p>
          <p class="mb-2">
            Moving this image will change its URL from
            <code class="text-xs bg-base-100/10 px-1 py-0.5 rounded"
              >/{currentAlbum}/{image.filename}</code
            >
            to
            <code class="text-xs bg-base-100/10 px-1 py-0.5 rounded"
              >/{selectedAlbum}/{image.filename}</code
            >
          </p>
          <p>
            You'll need to update links wherever you're using this image. The old URL will redirect,
            but cache may take up to 24 hours to invalidate.
          </p>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex gap-2 justify-end">
        <button type="button" class="btn btn-ghost" onclick={handleCancel} disabled={moving}>
          Cancel
        </button>
        <button
          type="button"
          class="btn btn-primary"
          onclick={handleMove}
          disabled={moving || selectedAlbum === currentAlbum}
        >
          {#if moving}
            <span class="loading loading-spinner loading-sm"></span>
            Moving...
          {:else}
            Move Image
          {/if}
        </button>
      </div>
    </div>

    <!-- Backdrop -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="modal-backdrop" onclick={handleCancel}></div>
  </div>
{/if}
