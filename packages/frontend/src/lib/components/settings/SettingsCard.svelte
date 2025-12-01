<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    description?: string;
    children: Snippet;
  }

  const { title, description, children }: Props = $props();
</script>

<div class="card bg-base-200">
  <div class="card-body">
    <h3 class="card-title text-lg">{title}</h3>
    {#if description}
      <p class="text-sm text-base-content/70 flex-0">{description}</p>
    {/if}

    {@render children()}
  </div>
</div>
