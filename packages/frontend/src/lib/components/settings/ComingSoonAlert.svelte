<script lang="ts">
  import { Info } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    title?: string;
    message: string;
    type?: 'info' | 'warning';
  }

  const { title = t(m.settings_coming_soon_title), message, type = 'info' }: Props = $props();
</script>

<div class="alert {type === 'info' ? 'alert-info' : 'alert-warning'} mt-4">
  <Info class="w-5 h-5" />
  <div>
    <div class="font-medium">{title}</div>
    <div class="text-sm opacity-70">{message}</div>
  </div>
</div>
