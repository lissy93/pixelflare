<script lang="ts">
  import { slide } from 'svelte/transition';
  import { ChevronRight } from '@lucide/svelte';
  import { getCollapseState, setCollapseState } from '$lib/utils/homepage-sections';
  import type { Snippet } from 'svelte';

  interface Props {
    id: string;
    title: string;
    viewAllHref?: string;
    viewAllText?: string;
    defaultCollapsed?: boolean;
    children?: Snippet;
  }

  const {
    id,
    title,
    viewAllHref,
    viewAllText,
    defaultCollapsed = false,
    children,
  }: Props = $props();

  // Load collapse state immediately (before first render)
  // Using a function to avoid Svelte warning about capturing initial values
  const getInitialState = () => {
    const savedState = getCollapseState(id);
    return savedState !== null ? savedState : defaultCollapsed;
  };

  let isCollapsed = $state(getInitialState());
  let isHovered = $state(false);
  let previousValue = $state(getInitialState());

  // Save collapse state when it changes
  $effect(() => {
    // Only save if the value actually changed (not on initial render)
    if (isCollapsed !== previousValue) {
      setCollapseState(id, isCollapsed);
      previousValue = isCollapsed;
    }
  });

  function toggleCollapse() {
    isCollapsed = !isCollapsed;
  }

  const showArrow = $derived(isCollapsed || isHovered);
</script>

<section>
  <div class="flex items-center justify-between mb-4">
    <button
      onclick={toggleCollapse}
      onmouseenter={() => (isHovered = true)}
      onmouseleave={() => (isHovered = false)}
      class="flex items-center gap-2 group cursor-pointer text-left transition-all duration-200 hover:opacity-80"
      class:pr-2={showArrow}
      aria-expanded={!isCollapsed}
      aria-label={isCollapsed ? `Expand ${title}` : `Collapse ${title}`}
    >
      <!-- Chevron with smooth slide and rotate animations -->
      <div
        class="transition-all duration-300 ease-out overflow-hidden"
        class:w-0={!showArrow}
        class:w-5={showArrow}
        class:opacity-0={!showArrow}
        class:opacity-100={showArrow}
      >
        <div
          class="w-5 flex-shrink-0 transition-transform duration-300 ease-out"
          class:rotate-90={!isCollapsed}
          class:rotate-0={isCollapsed}
        >
          <ChevronRight class="w-5 h-5" />
        </div>
      </div>

      <h2 class="text-xl font-bold transition-all duration-300 ease-out">
        {title}
      </h2>
    </button>

    {#if viewAllHref && viewAllText}
      <a href={viewAllHref} class="btn btn-sm">{viewAllText}</a>
    {/if}
  </div>

  {#if !isCollapsed}
    <div transition:slide={{ duration: 300 }}>
      {@render children?.()}
    </div>
  {/if}
</section>

<style>
  button {
    -webkit-tap-highlight-color: transparent;
  }
</style>
