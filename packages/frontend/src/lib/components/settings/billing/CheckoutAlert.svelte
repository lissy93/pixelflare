<script lang="ts">
  import { CheckCircle, TriangleAlert } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    success?: boolean;
    canceled?: boolean;
  }

  const { success = false, canceled = false }: Props = $props();
</script>

{#if success}
  <div class="alert alert-success">
    <CheckCircle class="w-5 h-5" />
    <span>{t(m.billing_checkout_success)}</span>
  </div>
{/if}

{#if canceled}
  <div class="alert alert-warning">
    <TriangleAlert class="w-5 h-5" />
    <span>{t(m.billing_checkout_canceled)}</span>
  </div>
{/if}
