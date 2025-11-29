<script lang="ts">
  import type { ComponentType, Snippet } from 'svelte';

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
  class="btn btn-lg justify-start {isActive ? 'btn-primary' : 'btn-ghost'}"
>
  {#if icon}
    {#if isComponent(icon)}
      {@const Icon = icon}
      <Icon class="w-5 h-5" />
    {:else}
      {@render icon()}
    {/if}
  {/if}
  <div class="flex-1 text-left">
    {#if label}
      <div class="font-medium">{label}</div>
    {/if}
    {#if description}
      <div class="text-xs opacity-70">{description}</div>
    {/if}
  </div>
  {#if isActive}
    <div class="badge badge-primary badge-sm">Active</div>
  {/if}
</button>
