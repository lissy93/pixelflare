<script lang="ts">
  import type { SubscriptionInfo } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';
  import { formatBillingDate } from '$lib/utils/format';
  import PlanStatusBadge from './PlanStatusBadge.svelte';
  import PaymentMethodDisplay from './PaymentMethodDisplay.svelte';
  import PastDueAlert from './PastDueAlert.svelte';
  import InvoiceTable from './InvoiceTable.svelte';

  interface Props {
    subscription: SubscriptionInfo;
    onManageBilling: () => void;
  }

  const { subscription, onManageBilling }: Props = $props();
</script>

<div class="space-y-4">
  <div class="flex items-start justify-between bg-base-300/80 p-4 rounded-lg">
    <div class="flex-1">
      <div class="flex items-center gap-3">
        <h3 class="text-lg font-semibold capitalize">{subscription.plan_tier} Plan</h3>
        <PlanStatusBadge status={subscription.status} />
      </div>
      {#if subscription.billing_cycle}
        <p class="text-sm text-base-content/60 mt-1">
          ${subscription.price_usd}
          {subscription.billing_cycle === 'monthly'
            ? t(m.billing_per_month)
            : t(m.billing_per_year)}
        </p>
      {/if}
      {#if subscription.cancel_at_period_end && subscription.current_period_end}
        <p class="text-xs text-warning mt-1">
          {t(m.billing_grace_period, { date: formatBillingDate(subscription.current_period_end) })}
        </p>
      {:else if subscription.current_period_end && subscription.status === 'active'}
        <p class="text-xs text-base-content/50 mt-1">
          {t(m.billing_renews_on, { date: formatBillingDate(subscription.current_period_end) })}
        </p>
      {/if}
    </div>
    {#if subscription.status && subscription.status !== 'canceled'}
      <button class="btn btn-sm btn-primary" onclick={onManageBilling}>
        {t(m.billing_manage_billing)}
      </button>
    {/if}
  </div>

  <PaymentMethodDisplay paymentMethod={subscription.payment_method} />

  {#if subscription.status === 'past_due'}
    <PastDueAlert onUpdatePayment={onManageBilling} />
  {/if}

  {#if subscription.invoices}
    <InvoiceTable invoices={subscription.invoices} />
  {/if}
</div>
