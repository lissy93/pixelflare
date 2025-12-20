<script lang="ts">
  import type { SubscriptionInfo } from '@pixflare/shared/types';
  import { ChevronDown, ChevronUp } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';
  import { formatBillingDate } from '$lib/utils/format';
  import { getPlanConfig, type PlanTier } from '@pixflare/config';
  import PlanStatusBadge from './PlanStatusBadge.svelte';
  import PaymentMethodDisplay from './PaymentMethodDisplay.svelte';
  import PastDueAlert from './PastDueAlert.svelte';
  import InvoiceTable from './InvoiceTable.svelte';

  interface Props {
    subscription: SubscriptionInfo;
    onManageBilling: () => void;
  }

  const { subscription, onManageBilling }: Props = $props();

  let showInvoices = $state(false);

  // Calculate days until renewal
  const daysUntilRenewal = $derived(() => {
    if (!subscription.current_period_end) return null;
    const end = new Date(subscription.current_period_end);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  });

  // Calculate annual savings
  const annualSavings = $derived(() => {
    if (subscription.billing_cycle !== 'annual') return null;
    const planConfig = getPlanConfig(subscription.plan_tier as PlanTier);
    if (!planConfig) return null;
    const monthlyYearlyCost = planConfig.price_monthly_usd * 12;
    const savings = monthlyYearlyCost - planConfig.price_annual_usd;
    return savings > 0 ? savings : null;
  });
</script>

<div class="space-y-4">
  <!-- Main plan info -->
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

      <!-- Renewal info with countdown -->
      {#if subscription.cancel_at_period_end && subscription.current_period_end}
        <p class="text-xs text-warning mt-1">
          {t(m.billing_grace_period, { date: formatBillingDate(subscription.current_period_end) })}
        </p>
      {:else if subscription.current_period_end && subscription.status === 'active'}
        <p class="text-xs text-base-content/50 mt-1">
          {#if daysUntilRenewal() !== null}
            {#if daysUntilRenewal() === 0}
              {t(m.billing_renews_today)}
            {:else if daysUntilRenewal() === 1}
              {t(m.billing_renews_in_day)} ({formatBillingDate(subscription.current_period_end)})
            {:else if daysUntilRenewal() && daysUntilRenewal()! > 0}
              {t(m.billing_renews_in_days, { days: daysUntilRenewal() })} ({formatBillingDate(
                subscription.current_period_end
              )})
            {:else}
              {t(m.billing_renews_on, { date: formatBillingDate(subscription.current_period_end) })}
            {/if}
          {:else}
            {t(m.billing_renews_on, { date: formatBillingDate(subscription.current_period_end) })}
          {/if}
        </p>
      {/if}

      <!-- Annual savings -->
      {#if annualSavings()}
        <p class="text-xs text-success mt-1">
          {t(m.billing_annual_savings, { amount: `$${annualSavings()}` })}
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

  <!-- Collapsible invoices -->
  {#if subscription.invoices && subscription.invoices.length > 0}
    <div class="space-y-2">
      <button
        class="btn btn-sm btn-ghost w-full justify-between"
        onclick={() => (showInvoices = !showInvoices)}
      >
        <span>
          {showInvoices
            ? t(m.billing_hide_invoices)
            : t(m.billing_view_invoices, { count: subscription.invoices.length })}
        </span>
        {#if showInvoices}
          <ChevronUp class="w-4 h-4" />
        {:else}
          <ChevronDown class="w-4 h-4" />
        {/if}
      </button>

      {#if showInvoices}
        <InvoiceTable invoices={subscription.invoices} limit={12} />
      {/if}
    </div>
  {/if}
</div>
