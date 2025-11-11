<script lang="ts">
  import { Expand, Minimize2, ChevronLeft, ChevronRight } from 'lucide-svelte';
  import type { ImageResource } from '$shared/types';
  import type { Snippet } from 'svelte';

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
  }: Props = $props();

  let imageContainerHovered = $state(false);
</script>

<div
  class="relative"
  role="group"
  aria-label="Image viewer"
  onmouseenter={() => (imageContainerHovered = true)}
  onmouseleave={() => (imageContainerHovered = false)}
>
  <div class="card bg-base-200 shadow-lg {isExpanded ? '' : 'h-fit'}">
    <figure class="p-4">
      <img
        src={image.urls.default}
        alt={image.alt || image.filename}
        class="w-full rounded-lg {isExpanded
          ? 'h-auto max-h-[calc(100vh-12rem)] object-contain'
          : ''}"
        loading="lazy"
      />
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
      aria-label={isExpanded ? 'Minimize view' : 'Expand view'}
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
        aria-label="Previous image (Left arrow key)"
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
        aria-label="Next image (Right arrow key)"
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
