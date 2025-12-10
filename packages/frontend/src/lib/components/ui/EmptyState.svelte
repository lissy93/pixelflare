<script lang="ts">
  import type { ComponentType } from 'svelte';

  const {
    icon,
    title,
    description,
    actionText,
    actionIcon,
    actionHref,
    actionOnClick,
    actions = [],
    loading = false,
    variant = 'default',
    showCard = true,
    iconSize = 16,
    fullWidth = false,
  }: {
    icon?: ComponentType;
    title: string;
    description?: string;
    actionText?: string;
    actionIcon?: ComponentType;
    actionHref?: string;
    actionOnClick?: () => void;
    actions?: Array<{
      text: string;
      icon?: ComponentType;
      href?: string;
      onClick?: () => void;
      variant?: string;
    }>;
    loading?: boolean;
    variant?: 'default' | 'info' | 'warning' | 'error' | 'success';
    showCard?: boolean;
    iconSize?: number;
    fullWidth?: boolean;
  } = $props();

  const variantClasses = {
    default: 'opacity-50',
    info: 'text-info opacity-50',
    warning: 'text-warning opacity-50',
    error: 'text-error opacity-50',
    success: 'text-success opacity-50',
  };

  const allActions = $derived(
    actionText
      ? [
          { text: actionText, icon: actionIcon, href: actionHref, onClick: actionOnClick },
          ...actions,
        ]
      : actions
  );
</script>

<div
  class="flex flex-col items-center justify-center p-12 text-center mx-auto"
  class:max-w-2xl={!fullWidth}
  class:card={showCard}
  class:bg-base-200={showCard}
  class:shadow-sm={showCard}
>
  {#if loading}
    <span class="loading loading-spinner loading-lg mb-4 {variantClasses[variant]}"></span>
  {:else if icon}
    {@const Icon = icon}
    <div class="mb-4 {variantClasses[variant]}">
      <Icon class="w-{iconSize} h-{iconSize}" />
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

  {#if allActions.length > 0}
    <div class="flex gap-2 flex-wrap justify-center">
      {#each allActions as action}
        {#if action.onClick}
          <button class="btn {action.variant || 'btn-primary'}" onclick={action.onClick}>
            {#if action.icon}
              {@const ActionIcon = action.icon}
              <ActionIcon class="w-4 h-4" />
            {/if}
            {action.text}
          </button>
        {:else if action.href}
          <a href={action.href} class="btn {action.variant || 'btn-primary'}">
            {#if action.icon}
              {@const ActionIcon = action.icon}
              <ActionIcon class="w-4 h-4" />
            {/if}
            {action.text}
          </a>
        {/if}
      {/each}
    </div>
  {/if}
</div>
