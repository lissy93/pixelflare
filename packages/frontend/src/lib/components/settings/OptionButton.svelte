<script lang="ts">
  import type { ComponentType, Snippet } from 'svelte';
  import { scale, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { t, m } from '$lib/utils/language';

  interface Props {
    label?: string;
    description?: string;
    icon?: ComponentType | Snippet;
    isActive: boolean;
    onClick: () => void;
    disabled?: boolean;
  }

  const { label, description, icon, isActive, onClick, disabled = false }: Props = $props();

  // Check if icon is a Svelte component or a snippet
  function isComponent(val: unknown): val is ComponentType {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return typeof val === 'function' && (val.prototype || (val as any).$$render);
  }
</script>

<button
  type="button"
  onclick={onClick}
  {disabled}
  class="group btn btn-lg justify-start transition-all duration-300
         {isActive ? 'btn-primary scale-[1.02]' : 'btn-soft hover:scale-[1.01]'}"
>
  <div
    class="transition-all duration-300 {isActive
      ? 'scale-110 animate-pulse-subtle'
      : 'group-hover:scale-110'}"
  >
    {#if icon}
      {#if isComponent(icon)}
        {@const Icon = icon}
        <Icon class="w-5 h-5" />
      {:else}
        {@render icon()}
      {/if}
    {/if}
  </div>
  <div class="flex-1 text-left">
    {#if label}
      <div class="font-medium">{label}</div>
    {/if}
    {#if description}
      <div class="text-xs opacity-70">{description}</div>
    {/if}
  </div>
  {#if isActive}
    <div
      class="badge badge-primary badge-sm"
      in:fly={{ x: 10, duration: 300, easing: cubicOut }}
      out:scale={{ duration: 200, easing: cubicOut }}
    >
      {t(m.settings_option_button_active)}
    </div>
  {/if}
</button>

<style>
  @keyframes pulse-subtle {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.9;
    }
  }

  .animate-pulse-subtle {
    animation: pulse-subtle 2s ease-in-out infinite;
  }
</style>
