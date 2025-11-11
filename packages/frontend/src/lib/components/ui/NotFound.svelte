<script lang="ts">
  import type { ComponentType } from 'svelte';
  import { Image } from 'lucide-svelte';

  interface Action {
    label: string;
    href: string;
    icon?: ComponentType;
    variant?: 'primary' | 'ghost' | 'soft';
  }

  interface Props {
    title?: string;
    message: string;
    icon?: ComponentType;
    actions?: Action[];
  }

  const { title = 'Not Found', message, icon: Icon = Image, actions = [] }: Props = $props();
</script>

<div class="flex items-center justify-center min-h-[60vh]">
  <div class="card bg-base-200 shadow-md max-w-md w-full">
    <div class="card-body text-center space-y-4">
      <div class="flex justify-center">
        <div class="rounded-full p-4 bg-base-300 flex items-center justify-center">
          <Icon class="w-20 h-20" />
        </div>
      </div>
      <div class="space-y-2">
        <h2 class="text-2xl font-bold">{title}</h2>
        <p class="opacity-70">
          {message}
        </p>
      </div>
      {#if actions.length > 0}
        <div class="flex gap-2 justify-center flex-wrap">
          {#each actions as action}
            {@const ActionIcon = action.icon}
            <a
              href={action.href}
              class="btn btn-soft {action.variant === 'primary'
                ? 'btn-primary'
                : action.variant === 'ghost'
                  ? 'btn-ghost'
                  : ''}"
            >
              {#if ActionIcon}
                <ActionIcon class="w-4 h-4" />
              {/if}
              {action.label}
            </a>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</div>
