<script lang="ts">
  import type { ComponentType } from 'svelte';

  const {
    icon: Icon,
    label,
    value,
    loading = false,
  }: {
    icon: ComponentType;
    label: string;
    value: string;
    loading?: boolean;
  } = $props();
</script>

<div class="bg-base-200 rounded-lg p-3">
  {#if loading}
    <div class="flex items-center gap-2">
      <div class="skeleton h-5 w-5 rounded"></div>
      <div class="flex-1">
        <div class="skeleton h-3 w-16 mb-1"></div>
        <div class="skeleton h-4 w-20"></div>
      </div>
    </div>
  {:else}
    <div class="flex items-center gap-2">
      <Icon class="h-5 w-5 text-primary opacity-70 flex-shrink-0" />
      <div class="min-w-0 flex-1">
        <div class="text-xs text-base-content/60 truncate">{label}</div>
        <div class="text-sm font-semibold truncate" title={value}>{value}</div>
      </div>
    </div>
  {/if}
</div>
