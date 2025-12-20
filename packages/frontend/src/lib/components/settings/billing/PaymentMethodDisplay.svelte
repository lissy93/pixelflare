<script lang="ts">
  import type { PaymentMethodInfo } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    paymentMethod: PaymentMethodInfo | null;
  }

  const { paymentMethod }: Props = $props();
</script>

{#if paymentMethod}
  <div class="text-sm">
    <span class="text-base-content/60">{t(m.billing_payment_method)}:</span>
    <span class="capitalize">{paymentMethod.brand}</span>
    •••• {paymentMethod.last4}
    {#if paymentMethod.exp_month && paymentMethod.exp_year}
      <span class="text-base-content/50">
        ({paymentMethod.exp_month}/{paymentMethod.exp_year})
      </span>
    {/if}
  </div>
{/if}
