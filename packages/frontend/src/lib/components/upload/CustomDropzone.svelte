<script lang="ts">
  import { Upload, Link, Clipboard, Plus } from 'lucide-svelte';
  import type Uppy from '@uppy/core';
  import toast from '$lib/components/ui/Toast/toast.svelte';

  interface Props {
    uppy: Uppy | null;
    onImportFromURL: () => void;
    onActualImportFromURL?: (url: string) => Promise<void>;
    onActualBulkImport?: (urls: string[]) => Promise<void>;
    miniView?: boolean;
    lessPadding?: boolean;
    hideButtons?: boolean;
  }

  const {
    uppy,
    onImportFromURL,
    onActualImportFromURL,
    onActualBulkImport,
    miniView,
    lessPadding = false,
    hideButtons = false,
  }: Props = $props();

  let isDragging = $state(false);
  let fileInputRef = $state<HTMLInputElement>();

  // Detect if user is on Mac
  const isMac =
    typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    isDragging = true;
  }

  function handleDragLeave(e: DragEvent) {
    e.preventDefault();
    isDragging = false;
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    isDragging = false;

    if (!uppy) return;

    const files = e.dataTransfer?.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        try {
          uppy.addFile({
            name: file.name,
            type: file.type,
            data: file,
          });
        } catch (err: any) {
          console.error('Failed to add file:', err);
          // Provide user-friendly error message
          if (err.message && err.message.includes('duplicate')) {
            toast.warning(`"${file.name}" is already in the upload queue`);
          } else {
            toast.error(`Failed to add "${file.name}"`);
          }
        }
      }
    });
  }

  function handleFileSelect(e: Event) {
    if (!uppy) return;

    const target = e.target as HTMLInputElement;
    const files = target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        try {
          uppy.addFile({
            name: file.name,
            type: file.type,
            data: file,
          });
        } catch (err: any) {
          console.error('Failed to add file:', err);
          // Provide user-friendly error message
          if (err.message && err.message.includes('duplicate')) {
            toast.warning(`"${file.name}" is already in the upload queue`);
          } else {
            toast.error(`Failed to add "${file.name}"`);
          }
        }
      }
    });

    // Reset input
    target.value = '';
  }

  function handleBrowseClick() {
    fileInputRef?.click();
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

  async function handlePaste() {
    if (!uppy) return;

    try {
      // Try to use navigator.clipboard.read() first for image data and text
      const items = await navigator.clipboard.read();
      let imageCount = 0;
      let hasImageData = false;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            hasImageData = true;
            const blob = await item.getType(type);
            // Use index and timestamp to ensure unique filenames
            const file = new File([blob], `pasted-${Date.now()}-${i}.${type.split('/')[1]}`, {
              type,
            });

            uppy.addFile({
              name: file.name,
              type: file.type,
              data: file,
            });
            imageCount++;
          }
        }
      }

      // If images were found, show success
      if (imageCount > 0) {
        toast.success(`${imageCount} image${imageCount > 1 ? 's' : ''} pasted from clipboard`);
        return;
      }

      // No image data found, try reading text for URLs
      if (!hasImageData) {
        try {
          const text = await navigator.clipboard.readText();
          if (text.trim()) {
            const urls = parseUrls(text);

            if (urls.length === 1 && onActualImportFromURL) {
              await onActualImportFromURL(urls[0]);
              return;
            } else if (urls.length > 1 && onActualBulkImport) {
              await onActualBulkImport(urls);
              return;
            } else if (urls.length > 0) {
              // Fallback: open import modal if callbacks not provided
              toast.info('URLs detected. Please use the Import from URL button.');
              return;
            }
          }
        } catch {
          // Text reading failed, continue to show warning
        }
      }

      // No clipboard content found - show helpful message
      toast.warning('No images found in clipboard. Try using Ctrl+V or drag & drop files instead.');
    } catch (err) {
      console.error('Failed to paste from clipboard:', err);
      // If permission denied or API not supported, suggest alternatives
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        toast.error(
          'Clipboard access denied. Please grant clipboard permissions or use Ctrl+V instead.'
        );
      } else {
        toast.warning('Unable to access clipboard. Try using Ctrl+V or drag & drop files instead.');
      }
    }
  }
</script>

{#snippet pasteShortcut(size: 'xs' | 'sm')}
  {#if isMac}
    <kbd class="kbd kbd-{size}">⌘</kbd>
  {:else}
    <kbd class="kbd kbd-{size}">Ctrl</kbd>
  {/if}
  <kbd class="kbd kbd-{size}">V</kbd>
{/snippet}

<input
  type="file"
  bind:this={fileInputRef}
  onchange={handleFileSelect}
  accept="image/*"
  multiple
  class="hidden"
/>

{#if !uppy}
  <!-- Skeleton loader while uppy initializes -->
  <div class="space-y-4">
    <div class="card bg-base-200 border-2 border-dashed border-base-content/20 animate-pulse">
      <div
        class="card-body items-center text-center p-4 {miniView || lessPadding
          ? 'sm:py-6'
          : 'sm:py-16'}"
      >
        {#if miniView}
          <div class="w-8 h-8 bg-base-300 rounded mb-2"></div>
          <div class="h-4 bg-base-300 rounded w-32 mb-1"></div>
          <div class="h-3 bg-base-300 rounded w-56"></div>
        {:else}
          <div class="w-16 h-16 bg-base-300 rounded mb-4"></div>
          <div class="h-7 bg-base-300 rounded w-72 max-w-full mb-2"></div>
          <div class="h-6 bg-base-300 rounded w-full max-w-2xl {hideButtons ? 'mb-4' : ''}"></div>
          {#if !hideButtons}
            <div class="h-4 bg-base-300 rounded w-96 max-w-full"></div>
          {/if}
        {/if}
      </div>
    </div>
    {#if !hideButtons}
      <div class="{miniView ? 'flex flex-col' : 'grid grid-cols-1 md:grid-cols-3'} gap-3">
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
        <div class="h-10 bg-base-200 rounded animate-pulse"></div>
      </div>
    {/if}
  </div>
{:else}
  <!-- Actual dropzone -->
  <div class="space-y-4">
    <!-- Dropzone -->
    <div
      role="button"
      tabindex="0"
      class="card bg-base-200 border-2 border-dashed transition-all duration-200
           {isDragging
        ? 'border-primary bg-primary/10 scale-[0.99]'
        : 'border-base-content/20 hover:border-primary/50'}"
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      ondrop={handleDrop}
      onclick={handleBrowseClick}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleBrowseClick();
        }
      }}
    >
      <div
        class="card-body items-center text-center p-4 {miniView || lessPadding
          ? 'sm:py-6 gap-0'
          : 'sm:py-16'}"
      >
        {#if miniView}
          <Plus class="w-8 h-8 opacity-40 mb-2" />
          <h3 class="text-base font-semibold mb-1">
            {isDragging ? 'Drop to add more' : 'Add more images'}
          </h3>
          <p class="text-xs opacity-70">
            Drag & drop, click to browse, or press {@render pasteShortcut('xs')} to paste
          </p>
        {:else}
          <Upload class="{lessPadding ? 'w-12 h-12' : 'w-16 h-16'} opacity-40 mb-4" />
          <h3 class="text-xl font-semibold mb-2">
            {isDragging ? 'Drop images here' : 'Drag and drop images here'}
          </h3>
          <p class="text-md opacity-70 mb-4">
            or click to browse your files, or press {@render pasteShortcut('sm')} to paste images, files
            or URLs
          </p>
          {#if !hideButtons}
            <p class="text-xs opacity-50">
              Supports: JPEG, PNG, WebP, AVIF, GIF, SVG, HEIC • Max 100MB per file
            </p>
          {/if}
        {/if}
      </div>
    </div>

    {#if !hideButtons}
      <!-- Alternative Upload Methods -->
      <div class="{miniView ? 'flex flex-col' : 'grid grid-cols-1 md:grid-cols-3'} gap-3">
        <!-- Browse Files Button -->
        <button
          type="button"
          onclick={handleBrowseClick}
          class="btn {miniView ? 'btn-sm rounded-sm' : ''} btn-secondary btn-soft gap-2"
        >
          <Upload class="w-4 h-4" />
          Browse Files
        </button>

        <!-- Import from URL -->
        <button
          type="button"
          onclick={onImportFromURL}
          class="btn {miniView ? 'btn-sm  rounded-sm' : ''} btn-secondary btn-soft gap-2"
        >
          <Link class="w-4 h-4" />
          Import from URL
        </button>

        <!-- Paste from Clipboard -->
        <button
          type="button"
          onclick={handlePaste}
          class="btn {miniView ? 'btn-sm  rounded-sm' : ''} btn-secondary btn-soft gap-2"
        >
          <Clipboard class="w-4 h-4" />
          Paste from Clipboard
        </button>
      </div>
    {/if}
  </div>
{/if}
