<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { X, Loader2 } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    isOpen: boolean;
    onImport: (url: string) => Promise<void>;
    onBulkImport: (urls: string[]) => Promise<void>;
    onCancel: () => void;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(), onImport, onBulkImport, onCancel }: Props = $props();
  /* eslint-enable prefer-const */

  type TabMode = 'single' | 'bulk';

  let activeTab = $state<TabMode>('single');
  let url = $state('');
  let bulkUrls = $state('');
  let importing = $state(false);
  let error = $state('');
  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;

  function resetForm() {
    url = '';
    bulkUrls = '';
    error = '';
    importing = false;
    activeTab = 'single';
  }

  function parseUrls(text: string): string[] {
    const potentialUrls = text
      .split(/[\n,\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const validUrls: string[] = [];

    for (const urlStr of potentialUrls) {
      try {
        const url = new URL(urlStr);
        if (url.protocol === 'http:' || url.protocol === 'https:') {
          validUrls.push(urlStr);
        }
      } catch {
        continue;
      }
    }

    return validUrls;
  }

  async function handleSubmit() {
    if (importing) return;

    if (activeTab === 'single') {
      if (!url.trim()) return;

      // Basic URL validation
      try {
        new URL(url);
      } catch {
        error = 'Please enter a valid URL';
        return;
      }

      importing = true;
      error = '';

      try {
        await onImport(url.trim());
        isOpen = false;
        resetForm();
      } catch (err) {
        error = err instanceof Error ? err.message : 'Failed to import image';
        importing = false;
      }
    } else {
      // Bulk import
      if (!bulkUrls.trim()) return;

      const urls = parseUrls(bulkUrls);

      if (urls.length === 0) {
        error = 'No valid URLs found. Please check your input.';
        return;
      }

      importing = true;
      error = '';

      try {
        await onBulkImport(urls);
        isOpen = false;
        resetForm();
      } catch (err) {
        error = err instanceof Error ? err.message : 'Failed to import images';
        importing = false;
      }
    }
  }

  function handleCancel() {
    if (importing) return;
    isOpen = false;
    resetForm();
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
        if (e.key === 'Escape' && isOpen && !importing) {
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
  <div
    class="modal modal-open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="import-dialog-title"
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
      class="modal-box w-full max-w-none m-0 rounded-none absolute top-0 md:relative md:max-w-lg md:rounded-2xl"
      transition:fly={{ y: -50, duration: 200, opacity: 0 }}
    >
      <!-- Header -->
      <div class="flex items-start justify-between mb-6">
        <div class="flex-1 min-w-0">
          <h3 id="import-dialog-title" class="text-lg font-bold mb-1">
            {t(m.upload_importFromUrl)}
          </h3>
          <p class="text-sm opacity-70">
            {activeTab === 'single'
              ? 'Paste the URL of an image to import'
              : 'Paste multiple URLs separated by spaces, commas, or newlines'}
          </p>
        </div>
        <button
          type="button"
          onclick={handleCancel}
          disabled={importing}
          class="btn btn-ghost btn-sm btn-circle flex-shrink-0"
          aria-label={t(m.common_close)}
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Tabs -->
      <div role="tablist" class="tabs tabs-box mb-4">
        <button
          type="button"
          role="tab"
          class="tab"
          class:tab-active={activeTab === 'single'}
          onclick={() => {
            activeTab = 'single';
            error = '';
          }}
          disabled={importing}
          aria-selected={activeTab === 'single'}
        >
          Single URL
        </button>
        <button
          type="button"
          role="tab"
          class="tab"
          class:tab-active={activeTab === 'bulk'}
          onclick={() => {
            activeTab = 'bulk';
            error = '';
          }}
          disabled={importing}
          aria-selected={activeTab === 'bulk'}
        >
          Bulk Import
        </button>
      </div>

      <!-- Form -->
      <form
        onsubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        class="space-y-4"
      >
        {#if activeTab === 'single'}
          <div class="form-control w-full">
            <label for="image-url" class="label">
              <span class="label-text font-medium">{t(m.upload_imageUrl)}</span>
            </label>
            <input
              id="image-url"
              type="url"
              bind:value={url}
              placeholder="https://example.com/image.jpg"
              disabled={importing}
              class="input input-bordered w-full
                     focus:input-primary focus:outline-none transition-colors duration-200"
              class:input-error={error}
              required
            />
            {#if error}
              <label for="image-url" class="label">
                <span class="label-text-alt text-error">{error}</span>
              </label>
            {/if}
          </div>
        {:else}
          <div class="form-control w-full">
            <label for="bulk-urls" class="label">
              <span class="label-text font-medium">{t(m.upload_imageUrls)}</span>
            </label>
            <textarea
              id="bulk-urls"
              bind:value={bulkUrls}
              placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.png&#10;https://example.com/image3.webp"
              disabled={importing}
              rows={8}
              class="textarea textarea-bordered w-full resize-none
                     focus:textarea-primary focus:outline-none transition-colors duration-200"
              class:textarea-error={error}
              required
            ></textarea>
            {#if error}
              <label for="bulk-urls" class="label">
                <span class="label-text-alt text-error">{error}</span>
              </label>
            {:else}
              <label for="bulk-urls" class="label">
                <span class="label-text-alt opacity-70">
                  Separate URLs with spaces, commas, or newlines (max 20)
                </span>
              </label>
            {/if}
          </div>
        {/if}

        <!-- Actions -->
        <div class="modal-action mt-6">
          <button
            type="button"
            onclick={handleCancel}
            disabled={importing}
            class="btn btn-ghost min-w-24"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={importing || (activeTab === 'single' ? !url.trim() : !bulkUrls.trim())}
            class="btn btn-primary min-w-24"
          >
            {#if importing}
              <Loader2 class="w-4 h-4 animate-spin" />
            {/if}
            Import
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
