<script lang="ts">
  import { Info } from 'lucide-svelte';

  interface Props {
    title?: string;
    message: string;
    type?: 'info' | 'warning';
  }

  const { title = 'Coming Soon', message, type = 'info' }: Props = $props();
</script>

<div class="alert {type === 'info' ? 'alert-info' : 'alert-warning'} mt-4">
  <Info class="w-5 h-5" />
  <div>
    <div class="font-medium">{title}</div>
    <div class="text-sm opacity-70">{message}</div>
  </div>
</div>
