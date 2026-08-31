<script lang="ts">
  import { slide } from 'svelte/transition';
  import { ChevronDown, ChevronUp } from '@lucide/svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    expanded?: boolean;
    children: Snippet;
  }

  // eslint-disable-next-line prefer-const -- $bindable requires let for entire destructuring
  let { title, expanded = $bindable(true), children }: Props = $props();
</script>

<button
  class="w-full flex items-center justify-between text-base-content/60 mt-4 mb-2 hover:text-base-content transition-colors"
  onclick={() => (expanded = !expanded)}
>
  <span class="cursor-pointer">{title}</span>
  {#if expanded}
    <ChevronUp class="w-4 h-4" />
  {:else}
    <ChevronDown class="w-4 h-4" />
  {/if}
</button>
{#if expanded}
  <div transition:slide={{ duration: 300 }}>
    {@render children()}
  </div>
{/if}
