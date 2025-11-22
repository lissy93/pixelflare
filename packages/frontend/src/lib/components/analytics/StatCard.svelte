<script lang="ts">
  import type { ComponentType } from 'svelte';

  const {
    icon,
    title,
    value,
    description,
    color = 'primary',
    loading = false,
  }: {
    icon: ComponentType;
    title: string;
    value: string;
    description: string;
    color?: 'primary' | 'secondary' | 'accent' | 'info';
    loading?: boolean;
  } = $props();
</script>

<div class="stat bg-base-300 rounded-lg">
  <div class="stat-figure text-{color}">
    <svelte:component this={icon} class="w-8 h-8" />
  </div>
  <div class="stat-title">{title}</div>
  <div class="stat-value text-{color}">
    {#if loading}
      <span class="loading loading-dots loading-md"></span>
    {:else}
      {value}
    {/if}
  </div>
  <div class="stat-desc">{description}</div>
</div>
