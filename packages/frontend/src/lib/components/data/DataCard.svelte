<script lang="ts">
  import type { ComponentType, Snippet } from 'svelte';

  interface Props {
    title: string;
    icon: ComponentType;
    loading?: boolean;
    actions?: Snippet;
    description?: Snippet;
    status?: Snippet;
  }

  const { title, icon: Icon, loading = false, actions, description, status }: Props = $props();
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <div class="flex items-start justify-between flex-col sm:flex-row gap-4 mb-0">
      <h2 class="text-2xl font-semibold flex gap-2 items-center">
        <Icon class="w-5 h-5 opacity-80" />
        {title}
      </h2>
      {#if actions}
        <div class="flex gap-2">
          {@render actions()}
        </div>
      {/if}
    </div>

    <div class="opacity-80 my-1">
      {#if description}
        {@render description()}
      {/if}
    </div>

    {#if loading}
      <div class="skeleton h-12 w-full"></div>
    {:else if status}
      {@render status()}
    {/if}
  </div>
</div>
