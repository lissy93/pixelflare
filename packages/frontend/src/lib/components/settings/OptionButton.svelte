<script lang="ts">
  import type { ComponentType } from 'svelte';

  interface Props {
    label: string;
    description: string;
    icon: ComponentType;
    isActive: boolean;
    onClick: () => void;
    disabled?: boolean;
  }

  const { label, description, icon: Icon, isActive, onClick, disabled = false }: Props = $props();
</script>

<button
  type="button"
  onclick={onClick}
  {disabled}
  class="btn btn-lg justify-start {isActive ? 'btn-primary' : 'btn-ghost'}"
>
  <Icon class="w-5 h-5" />
  <div class="flex-1 text-left">
    <div class="font-medium">{label}</div>
    <div class="text-xs opacity-70">{description}</div>
  </div>
  {#if isActive}
    <div class="badge badge-primary badge-sm">Active</div>
  {/if}
</button>
