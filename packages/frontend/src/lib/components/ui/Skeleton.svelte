<script lang="ts">
  /**
   * Skeleton Loader Component
   *
   * Displays an animated placeholder for loading content
   * Provides better perceived performance than spinners
   */

  const {
    variant = 'default',
    className = '',
  }: {
    variant?: 'default' | 'card' | 'table' | 'chart' | 'text';
    className?: string;
  } = $props();
</script>

{#if variant === 'card'}
  <div class="card bg-base-200 shadow-sm {className}">
    <div class="card-body">
      <div class="flex items-center gap-3 mb-4">
        <div class="skeleton h-8 w-8 rounded"></div>
        <div class="skeleton h-6 w-32"></div>
      </div>
      <div class="space-y-3">
        <div class="skeleton h-4 w-full"></div>
        <div class="skeleton h-4 w-5/6"></div>
        <div class="skeleton h-4 w-4/6"></div>
      </div>
    </div>
  </div>
{:else if variant === 'table'}
  <div class="space-y-2 {className}">
    <div class="skeleton h-10 w-full"></div>
    <div class="skeleton h-12 w-full"></div>
    <div class="skeleton h-12 w-full"></div>
    <div class="skeleton h-12 w-full"></div>
  </div>
{:else if variant === 'chart'}
  <div class="flex items-end justify-between gap-2 {className}" style="height: 200px;">
    {#each Array(12) as _}
      <div class="skeleton flex-1" style="height: {20 + Math.random() * 80}%"></div>
    {/each}
  </div>
{:else if variant === 'text'}
  <div class="space-y-2 {className}">
    <div class="skeleton h-4 w-full"></div>
    <div class="skeleton h-4 w-full"></div>
    <div class="skeleton h-4 w-3/4"></div>
  </div>
{:else}
  <div class="skeleton {className}"></div>
{/if}
