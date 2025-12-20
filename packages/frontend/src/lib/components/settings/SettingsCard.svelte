<script lang="ts">
  import type { Snippet, ComponentType } from 'svelte';
  import type { Icon } from 'lucide-svelte';

  interface Props {
    title?: string;
    description?: string;
    icon?: ComponentType<Icon>;
    id?: string;
    children: Snippet;
  }

  const { title, description, icon, id, children }: Props = $props();
</script>

<div class="card bg-base-200" {id}>
  <div class="card-body">
    {#if title}
      <h3 class="card-title text-lg">
        {#if icon}
          {@const Icon = icon}
          <Icon class="w-5 h-5" />
        {/if}
        {title}
      </h3>
    {/if}
    {#if description}
      <p class="text-sm text-base-content/70 flex-0">{description}</p>
    {/if}

    {@render children()}
  </div>
</div>
