<script lang="ts">
  import type { ComponentType } from 'svelte';

  const {
    icon,
    title,
    description,
    actionText,
    actionHref,
    actionOnClick,
  }: {
    icon?: ComponentType;
    title: string;
    description?: string;
    actionText?: string;
    actionHref?: string;
    actionOnClick?: () => void;
  } = $props();
</script>

<div class="flex flex-col items-center justify-center p-12 text-center">
  {#if icon}
    {@const Icon = icon}
    <div class="mb-4 opacity-50">
      <Icon class="w-16 h-16" />
    </div>
  {/if}

  <h3 class="mb-2 text-lg font-semibold">
    {title}
  </h3>

  {#if description}
    <p class="mb-6 text-sm opacity-70 max-w-md">
      {description}
    </p>
  {/if}

  {#if actionText}
    {#if actionOnClick}
      <button class="btn btn-primary" onclick={actionOnClick}>
        {actionText}
      </button>
    {:else if actionHref}
      <a href={actionHref} class="btn btn-primary">
        {actionText}
      </a>
    {/if}
  {/if}
</div>
