<script lang="ts">
  import type { ImageResource } from '@pixflare/shared/types';
  import { formatRelativeTime } from '$lib/utils/format';
  import EncryptedImagePlaceholder from '$lib/components/public-profile/EncryptedImagePlaceholder.svelte';

  interface Props {
    image: ImageResource;
    owner: string;
    album: string;
  }

  const { image, owner, album }: Props = $props();

  let imageLoading = $state(true);
  let imageLoaded = $state(false);
  let imageLoadError = $state(false);

  function handleImageLoad() {
    imageLoading = false;
    requestAnimationFrame(() => {
      imageLoaded = true;
    });
  }

  function handleImageError() {
    imageLoading = false;
    imageLoadError = true;
  }

  const thumbnailUrl = $derived.by(() => {
    return image.urls.variants.w256 || image.urls.default;
  });
</script>

<a
  href="/u/{owner}/{album}/{image.filename}"
  class="card bg-base-200 shadow-lg hover:shadow-xl transition-all duration-200 cursor-pointer overflow-hidden group focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-base-100"
>
  <!-- Image Preview -->
  <figure class="aspect-video bg-base-300 relative overflow-hidden">
    {#if image.status.is_encrypted}
      <EncryptedImagePlaceholder />
    {:else}
      {#if imageLoading && !imageLoadError}
        <div class="skeleton w-full h-full absolute inset-0"></div>
      {/if}

      <img
        src={thumbnailUrl}
        alt={image.alt || image.filename}
        class="w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-105 {imageLoaded
          ? 'opacity-100'
          : 'opacity-0'}"
        loading="lazy"
        decoding="async"
        onload={handleImageLoad}
        onerror={handleImageError}
      />

      {#if imageLoadError}
        <div
          class="absolute inset-0 flex items-center justify-center bg-base-300 text-sm opacity-50"
        >
          Failed to load
        </div>
      {/if}
    {/if}
  </figure>

  <!-- Info -->
  <div class="card-body p-3">
    <p class="text-sm font-medium truncate" title={image.filename}>
      {image.filename}
    </p>
    {#if image.alt}
      <p class="text-xs opacity-70 line-clamp-2">{image.alt}</p>
    {/if}
    <p class="text-xs opacity-50 mt-1">{formatRelativeTime(image.created_at)}</p>
  </div>
</a>
