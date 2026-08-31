<script lang="ts">
  import { Check, Info } from '@lucide/svelte';
  import type { Component } from 'svelte';

  interface Props {
    type: 'success' | 'info' | 'warning' | 'error';
    icon?: Component;
    message: string;
  }

  const { type, icon, message }: Props = $props();
</script>

<div class="alert alert-soft alert-{type} gap-2">
  {#if icon}
    {@const IconComponent = icon}
    <IconComponent class="w-5 h-5" />
  {:else if type === 'success'}
    <Check class="w-5 h-5" />
  {:else}
    <Info class="w-5 h-5" />
  {/if}
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  <div>{@html message}</div>
</div>
