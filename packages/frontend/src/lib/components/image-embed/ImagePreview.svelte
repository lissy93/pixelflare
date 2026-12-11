<script lang="ts">
  import { t, m } from '$lib/utils/language';
  import { getCdnHost } from '$lib/utils/cdn';
  import { formatBytes } from '$lib/utils/format';
  import type { ImageResource } from '@pixflare/shared/types';
  import { ImageOff } from '@lucide/svelte';

  interface Props {
    image: ImageResource | null;
    id?: string;
    loading?: boolean;
  }

  const { image, id, loading = false }: Props = $props();

  let imageError = $state(false);
  let imageLoading = $state(true);

  const cdnHost = getCdnHost() || 'https://pixelflare.cc';

  const previewUrl = $derived.by(() => {
    if (image) {
      return image.urls.variants?.w512 || image.urls.default;
    }
    if (id) {
      return `${cdnHost}/i/${id}`;
    }
    return '';
  });

  const displayName = $derived(image?.alt || image?.filename || 'Preview');
  const fileSize = $derived(image?.info.size_bytes ? formatBytes(image.info.size_bytes) : null);

  // Reset image loading state when URL changes
  $effect(() => {
    if (previewUrl) {
      imageLoading = true;
    }
  });

  function handleImageError() {
    imageError = true;
    imageLoading = false;
  }

  function handleImageLoad() {
    imageError = false;
    imageLoading = false;
  }
</script>

<div class="card bg-base-200 shadow-lg w-full h-full">
  <div class="card-body">
    <h3 class="card-title text-lg mb-3">{t(m.image_embed_preview_title)}</h3>

    <div class="flex flex-col items-center gap-4">
      <div
        class="w-full aspect-video bg-base-300 rounded-lg overflow-hidden flex items-center justify-center relative"
      >
        {#if imageLoading && !imageError}
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="loading loading-spinner loading-lg"></div>
          </div>
        {/if}
        {#if imageError && !image}
          <div class="flex flex-col items-center gap-2 text-base-content/40">
            <ImageOff size={48} />
            <p class="text-sm">Image not found</p>
          </div>
        {:else if previewUrl}
          <img
            src={previewUrl}
            alt={displayName}
            class="max-w-full max-h-full object-contain {imageLoading
              ? 'opacity-0'
              : 'opacity-100'} transition-opacity"
            loading="eager"
            onerror={handleImageError}
            onload={handleImageLoad}
          />
        {/if}
      </div>

      {#if loading && imageLoading && !imageError}
        <div class="w-full space-y-2">
          {#each Array(4) as _}
            <div class="h-5 bg-base-300 rounded animate-pulse"></div>
          {/each}
        </div>
      {:else if image && !imageError}
        <div class="w-full space-y-2 text-sm">
          <div class="flex justify-between">
            <span class="text-base-content/60">{t(m.image_embed_preview_id)}:</span>
            <span class="font-mono font-semibold">{image.id}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-base-content/60">{t(m.image_embed_preview_dimensions)}:</span>
            <span class="font-medium">{image.info.width} × {image.info.height}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-base-content/60">{t(m.image_embed_preview_format)}:</span>
            <span class="font-medium uppercase">
              {image.info.content_type?.split('/')[1] || 'Unknown'}
            </span>
          </div>
          {#if fileSize}
            <div class="flex justify-between">
              <span class="text-base-content/60">{t(m.image_embed_preview_size)}:</span>
              <span class="font-medium">{fileSize}</span>
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
</div>
