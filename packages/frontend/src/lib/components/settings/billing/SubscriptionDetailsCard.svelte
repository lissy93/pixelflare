<script lang="ts">
  import type { SubscriptionInfo } from '@pixflare/shared/types';
  import { ChevronDown } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import { formatBillingDate } from '$lib/utils/format';
  import { slide } from 'svelte/transition';
  import PlanStatusBadge from './PlanStatusBadge.svelte';
  import PastDueAlert from './PastDueAlert.svelte';
  import InvoiceTable from './InvoiceTable.svelte';

  interface Props {
    subscription: SubscriptionInfo;
    onManageBilling: () => void;
    loading?: boolean;
  }

  const { subscription, onManageBilling, loading = false }: Props = $props();

  let showDetailsTable = $state(false);
  let showAllInvoices = $state(false);

  const INITIAL_INVOICE_COUNT = 6;

  // Calculate days until renewal
  const daysUntilRenewal = $derived(() => {
    if (!subscription.current_period_end) return null;
    const end = new Date(subscription.current_period_end);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days;
  });

  // Format payment method for sentence
  const paymentMethodText = $derived(() => {
    const pm = subscription.payment_method;
    if (!pm) return null;
    return `${pm.brand} ${t(m.billing_card_ending)} ${pm.last4}`;
  });

  // Build readable subscription summary
  const subscriptionSummary = $derived(() => {
    const parts = [];

    // Status and plan
    const statusText = subscription.cancel_at_period_end
      ? 'canceling'
      : subscription.status || 'active';
    parts.push(`${statusText} subscription on the`);
    parts.push(`<strong>${subscription.plan_tier}</strong> plan`);

    // Billing cycle
    if (subscription.billing_cycle) {
      parts.push(`paying <strong>${subscription.billing_cycle}</strong>.`);
    }

    // Renewal info
    if (subscription.cancel_at_period_end && subscription.current_period_end) {
      parts.push(
        `Your subscription will end on <strong>${formatBillingDate(subscription.current_period_end)}</strong>.`
      );
    } else if (
      subscription.current_period_end &&
      subscription.status === 'active' &&
      daysUntilRenewal()
    ) {
      const days = daysUntilRenewal()!;
      const renewText = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
      parts.push(
        `Your plan will renew <strong>${renewText}</strong> (${formatBillingDate(subscription.current_period_end)})`
      );

      // Payment info
      if (subscription.price_usd && paymentMethodText()) {
        parts.push(
          `, and payment of <strong>$${subscription.price_usd}</strong> will be taken from your ${paymentMethodText()}.`
        );
      } else {
        parts.push('.');
      }
    }

    return parts.join(' ');
  });

  const visibleInvoices = $derived(() => {
    if (!subscription.invoices) return [];
    return showAllInvoices
      ? subscription.invoices
      : subscription.invoices.slice(0, INITIAL_INVOICE_COUNT);
  });

  const hasMoreInvoices = $derived(() => {
    return subscription.invoices && subscription.invoices.length > INITIAL_INVOICE_COUNT;
  });
</script>

{#if loading}
  <div class="space-y-6">
    <div class="skeleton h-24 w-full"></div>
    <div class="skeleton h-32 w-full"></div>
    <div class="skeleton h-48 w-full"></div>
  </div>
{:else}
  <div class="space-y-6">
    {#if subscription.status === 'past_due'}
      <PastDueAlert onUpdatePayment={onManageBilling} />
    {/if}

    <!-- 1. Manage Plan -->
    <div class="space-y-3">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h4 class="font-semibold text-base">{t(m.billing_manage_plan)}</h4>
          <p class="text-sm text-base-content/60 mt-0.5">
            {t(m.billing_manage_plan_description)}
          </p>
        </div>
        {#if subscription.status && subscription.status !== 'canceled'}
          <button
            class="btn btn-primary btn-sm shrink-0 transition-transform hover:scale-105"
            onclick={onManageBilling}
          >
            {t(m.billing_manage_billing)}
          </button>
        {/if}
      </div>
    </div>

    <div class="divider my-0"></div>

    <!-- 2. Subscription Details -->
    <div class="space-y-3">
      <div>
        <h4 class="font-semibold text-base">{t(m.billing_subscription_details)}</h4>
        <p class="text-sm text-base-content/80 mt-2 leading-relaxed">
          {t(m.billing_you_have)}
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html subscriptionSummary()}
        </p>
      </div>

      <!-- Collapsible details table -->
      <button
        class="btn btn-ghost btn-xs gap-2 transition-all"
        onclick={() => (showDetailsTable = !showDetailsTable)}
      >
        <span>{showDetailsTable ? t(m.billing_hide_details) : t(m.billing_show_details)}</span>
        <ChevronDown
          class="w-3.5 h-3.5 transition-transform duration-200 {showDetailsTable
            ? 'rotate-180'
            : ''}"
        />
      </button>

      {#if showDetailsTable}
        <div transition:slide={{ duration: 200 }} class="overflow-hidden">
          <div class="bg-base-200/50 rounded-lg p-4">
            <table class="table table-sm">
              <tbody>
                <tr>
                  <td class="font-medium">{t(m.billing_plan)}</td>
                  <td class="flex items-center gap-2 capitalize">
                    {subscription.plan_tier}
                    <PlanStatusBadge status={subscription.status} />
                  </td>
                </tr>
                <tr>
                  <td class="font-medium">{t(m.billing_billing_cycle)}</td>
                  <td class="capitalize">{subscription.billing_cycle || '—'}</td>
                </tr>
                <tr>
                  <td class="font-medium">{t(m.billing_price)}</td>
                  <td>
                    ${subscription.price_usd}
                    {subscription.billing_cycle === 'monthly'
                      ? t(m.billing_per_month)
                      : t(m.billing_per_year)}
                  </td>
                </tr>
                {#if subscription.current_period_end}
                  <tr>
                    <td class="font-medium">
                      {subscription.cancel_at_period_end
                        ? t(m.billing_ends_on)
                        : t(m.billing_renews_on_short)}
                    </td>
                    <td>{formatBillingDate(subscription.current_period_end)}</td>
                  </tr>
                {/if}
                {#if subscription.payment_method}
                  <tr>
                    <td class="font-medium">{t(m.billing_payment_method)}</td>
                    <td class="capitalize">
                      {subscription.payment_method.brand} •••• {subscription.payment_method.last4}
                      {#if subscription.payment_method.exp_month && subscription.payment_method.exp_year}
                        <span class="text-base-content/50 text-xs">
                          ({subscription.payment_method.exp_month}/{subscription.payment_method
                            .exp_year})
                        </span>
                      {/if}
                    </td>
                  </tr>
                {/if}
              </tbody>
            </table>
          </div>
        </div>
      {/if}
    </div>

    <!-- 3. Invoices -->
    {#if subscription.invoices && subscription.invoices.length > 0}
      <div class="divider my-0"></div>

      <div class="space-y-3">
        <h4 class="font-semibold text-base">{t(m.billing_invoices)}</h4>

        <div class="max-h-[400px] overflow-y-auto rounded-lg border border-base-300">
          <InvoiceTable invoices={visibleInvoices()} limit={999} />
        </div>

        {#if hasMoreInvoices()}
          <button
            class="btn btn-ghost btn-sm w-full gap-2 transition-all hover:bg-base-200"
            onclick={() => (showAllInvoices = !showAllInvoices)}
          >
            <span>
              {showAllInvoices
                ? t(m.billing_show_less)
                : t(m.billing_show_more, {
                    count: subscription.invoices.length - INITIAL_INVOICE_COUNT,
                  })}
            </span>
            <ChevronDown
              class="w-4 h-4 transition-transform duration-200 {showAllInvoices
                ? 'rotate-180'
                : ''}"
            />
          </button>
        {/if}
      </div>
    {/if}
  </div>
{/if}
