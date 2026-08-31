<script lang="ts">
  import { TriangleAlert } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    onUpdatePayment: () => void;
  }

  const { onUpdatePayment }: Props = $props();
</script>

<div class="alert alert-error">
  <TriangleAlert class="w-5 h-5" />
  <div>
    <p class="font-semibold">{t(m.billing_payment_failed_title)}</p>
    <p class="text-sm">{t(m.billing_payment_failed_message)}</p>
  </div>
  <button class="btn btn-sm" onclick={onUpdatePayment}>
    {t(m.billing_update_payment)}
  </button>
</div>
