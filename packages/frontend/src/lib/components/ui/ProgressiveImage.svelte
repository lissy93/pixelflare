<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    src: string;
    alt: string;
    width?: number;
    height?: number;
    class?: string;
    style?: string;
    loading?: 'lazy' | 'eager';
    aspectRatio?: string;
    thumbnailSrc?: string;
    fullResSrc?: string;
  }

  const {
    src,
    alt,
    width,
    height,
    class: className = '',
    style = '',
    loading = 'lazy',
    aspectRatio,
    thumbnailSrc,
    fullResSrc,
  }: Props = $props();

  let loaded = $state(false);
  let error = $state(false);
  let imgElement: HTMLImageElement;
  let currentSrc = $state('');
  let showThumbnail = $state(true);
  let fullResLoaded = $state(false);

  $effect(() => {
    currentSrc = src;
  });

  onMount(() => {
    if (imgElement?.complete) {
      loaded = true;
      showThumbnail = false;
    }

    // Preload full resolution image in background if provided
    if (fullResSrc && fullResSrc !== src && loaded) {
      const fullResImage = new Image();
      fullResImage.src = fullResSrc;
      fullResImage.onload = () => {
        currentSrc = fullResSrc;
      };
    }
  });

  function handleLoad() {
    loaded = true;
    showThumbnail = false;

    // After initial image loads, start loading full res if available
    if (fullResSrc && fullResSrc !== currentSrc) {
      const fullResImage = new Image();
      fullResImage.src = fullResSrc;
      fullResImage.onload = () => {
        // Mark as loaded so we can show the full-res layer
        fullResLoaded = true;
      };
    }
  }

  function handleError() {
    error = true;
  }

  const containerStyle = $derived.by(() => {
    let styles = style;
    if (aspectRatio) {
      styles += `aspect-ratio: ${aspectRatio};`;
    }
    return styles;
  });
</script>

<div class="relative bg-base-300 {className}" style={containerStyle} role="img" aria-label={alt}>
  {#if thumbnailSrc && showThumbnail && !error}
    <img
      src={thumbnailSrc}
      alt=""
      class="absolute inset-0 w-full h-full object-contain thumbnail-blur"
      aria-hidden="true"
      decoding="async"
    />
  {/if}

  <img
    bind:this={imgElement}
    src={currentSrc}
    {alt}
    {width}
    {height}
    {loading}
    onload={handleLoad}
    onerror={handleError}
    class="transition-opacity duration-200 {loaded ? 'opacity-100' : 'opacity-0'} {fullResLoaded
      ? 'opacity-0'
      : ''}"
    decoding="async"
    style={className.includes('object-contain')
      ? ''
      : 'width: 100%; height: 100%; object-fit: cover;'}
  />

  {#if fullResSrc}
    <img
      src={fullResSrc}
      {alt}
      {width}
      {height}
      class="absolute inset-0 transition-opacity duration-500 {fullResLoaded
        ? 'opacity-100'
        : 'opacity-0'}"
      decoding="async"
      style={className.includes('object-contain')
        ? ''
        : 'width: 100%; height: 100%; object-fit: cover;'}
      aria-hidden="true"
    />
  {/if}

  {#if !loaded && !error && !thumbnailSrc}
    <div class="absolute inset-0 skeleton"></div>
  {/if}

  {#if error}
    <div class="absolute inset-0 flex items-center justify-center bg-base-300">
      <span class="text-sm opacity-50">Failed to load image</span>
    </div>
  {/if}
</div>

<style>
  .thumbnail-blur {
    filter: blur(4px);
    animation: unblur 1s ease-out forwards;
  }

  @keyframes unblur {
    from {
      filter: blur(4px);
    }
    to {
      filter: blur(0px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    img {
      transition: none;
    }

    .thumbnail-blur {
      animation: none;
      filter: blur(2px);
    }
  }
</style>
