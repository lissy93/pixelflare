<script lang="ts">
  import type { BillingPlanInfo } from '@pixflare/shared/types';
  import { CheckCircle } from 'lucide-svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    plan: BillingPlanInfo;
    creatingCheckout: boolean;
    onUpgrade: (plan: BillingPlanInfo, cycle: 'monthly' | 'annual') => void;
  }

  const { plan, creatingCheckout, onUpgrade }: Props = $props();

  const annualDiscount = $derived(() => {
    if (plan.price_annual_usd === 0 || plan.price_monthly_usd === 0) return 0;
    const monthlyYearlyCost = plan.price_monthly_usd * 12;
    const savings = monthlyYearlyCost - plan.price_annual_usd;
    return Math.round((savings / monthlyYearlyCost) * 100);
  });
</script>

<div class="card bg-base-300/80 {plan.is_current ? 'ring-2 ring-primary' : ''}">
  <div class="card-body">
    <h3 class="card-title text-lg">
      {plan.name}
      {#if plan.is_current}
        <span class="badge badge-primary badge-sm">{t(m.billing_current_badge)}</span>
      {/if}
    </h3>
    <div class="mb-4">
      <div class="text-3xl font-bold">
        ${plan.price_monthly_usd}
        <span class="text-sm font-normal text-base-content/60">{t(m.billing_per_month)}</span>
      </div>
      {#if plan.price_annual_usd > 0}
        <div class="text-sm text-base-content/60">
          ${plan.price_annual_usd}{t(m.billing_per_year)}
          {#if annualDiscount() > 0}
            <span class="badge badge-sm ml-1">
              {t(m.billing_save_discount, { discount: annualDiscount() })}
            </span>
          {/if}
        </div>
      {/if}
    </div>
    <ul class="space-y-2 mb-4 flex-1">
      {#each plan.features as feature}
        <li class="flex items-start gap-2 text-sm">
          <CheckCircle class="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{feature}</span>
        </li>
      {/each}
    </ul>
    {#if !plan.is_current && plan.tier !== 'free'}
      <div class="space-y-2">
        <button
          class="btn btn-primary btn-sm w-full"
          onclick={() => onUpgrade(plan, 'monthly')}
          disabled={creatingCheckout}
        >
          {creatingCheckout ? t(m.billing_creating_session) : t(m.billing_upgrade)}
        </button>
        {#if plan.price_annual_usd > 0}
          <button
            class="btn btn-outline btn-sm w-full"
            onclick={() => onUpgrade(plan, 'annual')}
            disabled={creatingCheckout}
          >
            {creatingCheckout
              ? t(m.billing_creating_session)
              : `${t(m.billing_upgrade)} (${t(m.billing_billed_annually)})`}
          </button>
        {/if}
      </div>
    {/if}
  </div>
</div>
