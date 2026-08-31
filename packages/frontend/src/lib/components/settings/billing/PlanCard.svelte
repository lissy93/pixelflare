<script lang="ts">
  import type { BillingPlanInfo } from '@pixflare/shared/types';
  import { CheckCircle } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';

  interface Props {
    plan: BillingPlanInfo;
    creatingCheckout: boolean;
    displayCycle: 'monthly' | 'annual';
    onUpgrade: (plan: BillingPlanInfo, cycle: 'monthly' | 'annual') => void;
  }

  const { plan, creatingCheckout, displayCycle, onUpgrade }: Props = $props();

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
        {#if displayCycle === 'monthly'}
          ${plan.price_monthly_usd}
          <span class="text-sm font-normal text-base-content/60">{t(m.billing_per_month)}</span>
        {:else}
          ${plan.price_annual_usd}
          <span class="text-sm font-normal text-base-content/60">{t(m.billing_per_year)}</span>
        {/if}
      </div>
      {#if displayCycle === 'annual' && annualDiscount() > 0}
        <div class="text-sm text-success mt-1">
          {t(m.billing_save_discount, { discount: annualDiscount() })}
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
      <button
        class="btn btn-primary btn-sm w-full"
        onclick={() => onUpgrade(plan, displayCycle)}
        disabled={creatingCheckout}
      >
        {creatingCheckout ? t(m.billing_creating_session) : t(m.billing_upgrade)}
      </button>
    {/if}
  </div>
</div>
