<script lang="ts">
  import { AlertCircle, AlertTriangle, CheckCircle, Info } from 'lucide-svelte';
  import type { ComponentType } from 'svelte';

  interface Props {
    type?: 'error' | 'warning' | 'success' | 'info';
    message: string;
    class?: string;
  }

  let { type = 'info', message, class: className }: Props = $props();

  const icons: Record<string, ComponentType> = {
    error: AlertCircle,
    warning: AlertTriangle,
    success: CheckCircle,
    info: Info
  };

  const alertClasses: Record<string, string> = {
    error: 'alert-error',
    warning: 'alert-warning',
    success: 'alert-success',
    info: 'alert-info'
  };

  const Icon = $derived(icons[type]);
</script>

<div role="alert" class={['alert alert-soft ', alertClasses[type], className].filter(Boolean).join(' ')}>
  <svelte:component this={Icon} class="w-5 h-5 flex-shrink-0" />
  <span class="flex-1">{message}</span>
</div>
