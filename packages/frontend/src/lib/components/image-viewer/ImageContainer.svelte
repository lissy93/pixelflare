<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { Expand, Minimize2, ChevronLeft, ChevronRight, Lock, AlertCircle } from '@lucide/svelte';
  import type { ImageResource } from '$shared/types';
  import type { Snippet } from 'svelte';
  import { t, m } from '$lib/utils/language';
  import DecryptionAnimation from './DecryptionAnimation.svelte';

  interface Props {
    image: ImageResource;
    isExpanded: boolean;
    hasPrevious: boolean;
    hasNext: boolean;
    onToggleExpand: () => void;
    onPrevious: () => void;
    onNext: () => void;
    showExpandButton?: boolean;
    children?: Snippet;
    encryptedTokenUrl?: string | null;
    tokenGenerationError?: boolean;
    onRetryToken?: () => void;
  }

  const {
    image,
    isExpanded,
    hasPrevious,
    hasNext,
    onToggleExpand,
    onPrevious,
    onNext,
    showExpandButton = true,
    children,
    encryptedTokenUrl,
    tokenGenerationError = false,
    onRetryToken,
  }: Props = $props();

  const DECRYPTION_ANIMATION_DURATION_MS = 2000;

  let imageContainerHovered = $state(false);
  let displayUrl = $state<string | null>(null);
  let imageLoaded = $state(false);
  let isDecrypting = $state(false);

  async function loadImageUrl() {
    if (image.status?.is_encrypted) {
      if (encryptedTokenUrl) {
        displayUrl = encryptedTokenUrl;
        imageLoaded = false;

        isDecrypting = true;
        await new Promise((resolve) => setTimeout(resolve, DECRYPTION_ANIMATION_DURATION_MS));
        isDecrypting = false;
      } else {
        displayUrl = null;
      }
    } else {
      // Add cache-busting parameter using updated_at timestamp
      const baseUrl = image.urls?.default || null;
      if (baseUrl && image.updated_at) {
        const url = new URL(baseUrl);
        url.searchParams.set('v', new Date(image.updated_at).getTime().toString());
        displayUrl = url.toString();
      } else {
        displayUrl = baseUrl;
      }
    }
  }

  function handleImageLoad() {
    imageLoaded = true;
  }

  onMount(() => {
    loadImageUrl();
  });

  $effect(() => {
    if (image.id) {
      loadImageUrl();
    }
  });

  $effect(() => {
    if (encryptedTokenUrl && image.status?.is_encrypted) {
      loadImageUrl();
    }
  });
</script>

<div
  class="relative"
  role="group"
  aria-label={t(m.images_viewer)}
  onmouseenter={() => (imageContainerHovered = true)}
  onmouseleave={() => (imageContainerHovered = false)}
>
  <div class="card bg-base-200 shadow-lg {isExpanded ? '' : 'h-fit'}">
    <figure class="p-4 relative min-h-64">
      {#if tokenGenerationError}
        <!-- Error state with retry button -->
        <div
          class="w-full h-64 flex flex-col items-center justify-center gap-4 bg-error/10 rounded-lg"
          in:fade={{ duration: 300 }}
        >
          <AlertCircle class="w-16 h-16 text-error opacity-70" />
          <div class="text-center">
            <p class="text-sm font-medium">{t(m.image_container_failed)}</p>
            <p class="text-xs opacity-60 mt-1">{t(m.encryption_tokenGenerationFailed)}</p>
          </div>
          {#if onRetryToken}
            <button class="btn btn-error btn-sm" onclick={onRetryToken}>
              {t(m.image_container_retry)}
            </button>
          {/if}
        </div>
      {:else if !displayUrl}
        <!-- Lock icon placeholder while waiting for token -->
        <div
          class="w-full h-64 flex flex-col items-center justify-center gap-3 bg-base-300 rounded-lg"
          in:fade={{ duration: 300 }}
        >
          <Lock class="w-16 h-16 opacity-30" />
          <div class="text-center">
            <p class="text-sm opacity-60">{t(m.image_encryption_enabled)}</p>
            <p class="text-xs opacity-40 mt-1">{t(m.image_container_loading)}</p>
          </div>
        </div>
      {:else if isDecrypting}
        <DecryptionAnimation />
      {:else if displayUrl}
        <!-- Actual image with fade-in and unblur animation -->
        <img
          src={displayUrl}
          alt={image.alt || image.filename}
          class="w-full rounded-lg {isExpanded
            ? 'h-auto max-h-[calc(100vh-12rem)] object-contain'
            : ''} transition-all animate-blur duration-300 {imageLoaded
            ? 'opacity-100 blur-0'
            : 'opacity-70 blur-[1px]'}"
          onload={handleImageLoad}
          loading="lazy"
        />
      {/if}
    </figure>
  </div>

  <!-- Toggle Expand/Minimize Button (visible on hover, hidden on mobile) -->
  {#if showExpandButton}
    <button
      type="button"
      onclick={onToggleExpand}
      class="absolute top-6 right-6 btn btn-circle btn-sm {imageContainerHovered
        ? 'opacity-100'
        : 'opacity-0'} transition-opacity duration-200 bg-base-100/80 hover:bg-base-100 backdrop-blur-sm hidden lg:flex z-10"
      aria-label={isExpanded ? t(m.image_container_collapse) : t(m.image_container_expand)}
    >
      {#if isExpanded}
        <Minimize2 class="w-4 h-4" />
      {:else}
        <Expand class="w-4 h-4" />
      {/if}
    </button>
  {/if}

  <!-- Large Navigation Hit Areas (for expanded view only) -->
  {#if isExpanded}
    {#if hasPrevious}
      <button
        type="button"
        onclick={onPrevious}
        class="absolute left-0 top-0 bottom-0 w-24 md:w-32 flex items-center justify-start pl-4 group hover:bg-gradient-to-r hover:from-base-300/20 hover:to-transparent transition-all"
        aria-label={t(m.images_previousImage)}
      >
        <div
          class="btn btn-circle btn-lg bg-base-100/80 group-hover:bg-base-100 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        >
          <ChevronLeft class="w-6 h-6" />
        </div>
      </button>
    {/if}

    {#if hasNext}
      <button
        type="button"
        onclick={onNext}
        class="absolute right-0 top-0 bottom-0 w-24 md:w-32 flex items-center justify-end pr-4 group hover:bg-gradient-to-l hover:from-base-300/20 hover:to-transparent transition-all"
        aria-label={t(m.images_nextImage)}
      >
        <div
          class="btn btn-circle btn-lg bg-base-100/80 group-hover:bg-base-100 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        >
          <ChevronRight class="w-6 h-6" />
        </div>
      </button>
    {/if}
  {/if}

  {@render children?.()}
</div>
