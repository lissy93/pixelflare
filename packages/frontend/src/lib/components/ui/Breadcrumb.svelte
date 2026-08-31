<script lang="ts">
  import { ChevronRight, Home } from '@lucide/svelte';

  interface BreadcrumbItem {
    label: string;
    href?: string;
  }

  interface Props {
    items: BreadcrumbItem[];
    showHome?: boolean;
  }

  const { items, showHome = true }: Props = $props();
</script>

<nav aria-label="Breadcrumb" class="flex items-center gap-2 text-sm">
  {#if showHome}
    <a href="/" class="link link-hover flex items-center gap-1" aria-label="Home">
      <Home class="w-4 h-4" />
    </a>
    <ChevronRight class="w-3 h-3 opacity-50" aria-hidden="true" />
  {/if}

  {#each items as item, index}
    {#if index > 0}
      <ChevronRight class="w-3 h-3 opacity-50" aria-hidden="true" />
    {/if}

    {#if item.href && index < items.length - 1}
      <a href={item.href} class="link link-hover opacity-70 hover:opacity-100">
        {item.label}
      </a>
    {:else}
      <span class={index === items.length - 1 ? 'font-medium' : 'opacity-70'}>
        {item.label}
      </span>
    {/if}
  {/each}
</nav>
