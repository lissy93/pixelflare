<script lang="ts">
  import { AlertCircle, TriangleAlert, CheckCircle, Info } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';

  interface Props {
    type?: 'error' | 'warning' | 'success' | 'info';
    message: string;
    class?: string;
  }

  const { type = 'info', message, class: className }: Props = $props();

  const _icons: Record<string, ComponentType> = {
    error: AlertCircle,
    warning: TriangleAlert,
    success: CheckCircle,
    info: Info,
  };

  const alertClasses: Record<string, string> = {
    error: 'alert-error',
    warning: 'alert-warning',
    success: 'alert-success',
    info: 'alert-info',
  };
</script>

<div
  role="alert"
  class={['alert alert-soft ', alertClasses[type], className].filter(Boolean).join(' ')}
>
  {#if type === 'error'}
    <AlertCircle class="w-5 h-5 flex-shrink-0" />
  {:else if type === 'warning'}
    <TriangleAlert class="w-5 h-5 flex-shrink-0" />
  {:else if type === 'success'}
    <CheckCircle class="w-5 h-5 flex-shrink-0" />
  {:else}
    <Info class="w-5 h-5 flex-shrink-0" />
  {/if}
  <span class="flex-1">{message}</span>
</div>
