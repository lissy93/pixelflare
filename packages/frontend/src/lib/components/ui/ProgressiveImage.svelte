<script lang="ts">
  import { onMount } from 'svelte';
  import { logger } from '$lib/utils/logger';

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

  let baseLoaded = $state(false);
  let fullLoaded = $state(false);
  let fullError = $state(false);

  $effect(() => {
    baseLoaded = false;
    fullLoaded = false;
    fullError = false;
  });

  function preloadFull() {
    if (!fullResSrc || fullResSrc === src || fullError) return;
    const img = new Image();
    img.src = fullResSrc;
    img.onload = () => (fullLoaded = true);
    img.onerror = () => {
      fullError = true;
      logger.warn('Failed to load full-res image', { fullResSrc, fallback: src });
    };
  }

  onMount(() => {
    if (baseLoaded) preloadFull();
  });

  const containerStyle = $derived(aspectRatio ? `${style}aspect-ratio:${aspectRatio};` : style);
</script>

<div class="container {className}" style={containerStyle}>
  {#if thumbnailSrc && !baseLoaded}
    <img src={thumbnailSrc} alt="" class="layer thumb" aria-hidden="true" />
  {/if}

  <img
    {src}
    {alt}
    {width}
    {height}
    {loading}
    class="base-img {fullLoaded ? 'full-loaded' : ''}"
    style="object-fit:contain;"
    onload={() => {
      baseLoaded = true;
      preloadFull();
    }}
  />

  {#if fullResSrc && !fullError && fullLoaded}
    <img
      src={fullResSrc}
      alt=""
      {width}
      {height}
      class="layer full {fullLoaded ? 'loaded' : ''}"
      style="object-fit:contain;"
      aria-hidden="true"
    />
  {/if}

  {#if !baseLoaded && !thumbnailSrc}
    <div class="layer skeleton"></div>
  {/if}
</div>

<style>
  .container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    background: hsl(var(--b3));
    width: 100%;
    height: 100%;
  }

  .base-img {
    display: block;
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    object-fit: contain;
    &.full-loaded {
      filter: blur(16px);
      opacity: 0.1;
    }
  }

  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .thumb {
    object-fit: contain;
    filter: blur(8px);
    animation: fade-out 300ms ease forwards;
  }

  .full {
    object-fit: contain;
    animation: fade-in 400ms ease forwards;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes fade-out {
    to {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .thumb,
    .full {
      animation: none;
    }
    .thumb {
      filter: blur(4px);
    }
  }
</style>
