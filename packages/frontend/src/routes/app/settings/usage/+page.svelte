<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import StatCard from '$lib/components/analytics/StatCard.svelte';
  import UsageChart from '$lib/components/analytics/UsageChart.svelte';
  import CheckoutAlert from '$lib/components/settings/billing/CheckoutAlert.svelte';
  import SubscriptionDetailsCard from '$lib/components/settings/billing/SubscriptionDetailsCard.svelte';
  import PlanCard from '$lib/components/settings/billing/PlanCard.svelte';
  import QuotaCard from '$lib/components/settings/billing/QuotaCard.svelte';
  import SponsorBanner from '$lib/components/settings/billing/SponsorBanner.svelte';
  import { BarChart3, HardDrive, Image, TrendingUp, Info } from '@lucide/svelte';
  import type {
    UsageStatsResource,
    UsageLimitInfo,
    SubscriptionInfo,
    BillingPlanInfo,
  } from '@pixflare/shared/types';
  import {
    getUserUsageStats,
    getUsageLimits,
    getSubscription,
    getBillingPlans,
    createCheckoutSession,
    createPortalSession,
  } from '$lib/api/client';
  import { formatBytes, formatNumber } from '$lib/utils/format';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';
  import { isSubscriptionActive, type SubscriptionStatus } from '@pixflare/config';

  let loading = $state(true);
  let stats = $state<UsageStatsResource | null>(null);
  let limitInfo = $state<UsageLimitInfo | null>(null);
  let subscription = $state<SubscriptionInfo | null>(null);
  let billingPlans = $state<BillingPlanInfo[]>([]);
  let billingLoading = $state(true);
  let creatingCheckout = $state(false);
  let checkoutSuccess = $state(false);
  let checkoutCanceled = $state(false);
  let selectedCycle = $state<'monthly' | 'annual'>('monthly');

  const purchasablePlans = $derived(billingPlans.filter((p) => p.tier !== 'sponsor'));

  const hasActivePaidPlan = $derived(
    subscription &&
      (subscription.plan_tier === 'starter' || subscription.plan_tier === 'pro') &&
      isSubscriptionActive(subscription.status as SubscriptionStatus | null)
  );

  const showSponsorBanner = $derived(subscription?.is_sponsor !== undefined && !hasActivePaidPlan);

  async function loadStats() {
    loading = true;
    try {
      const [statsData, limitsData] = await Promise.all([
        getUserUsageStats(30, 0, []),
        getUsageLimits(),
      ]);
      stats = statsData;
      limitInfo = limitsData;
    } catch (err) {
      handleError(err, {
        operation: 'Load usage statistics',
        component: 'UsagePage',
        toast: 'Failed to load usage data',
      });
    } finally {
      loading = false;
    }
  }

  async function loadBilling() {
    billingLoading = true;
    try {
      const [subData, plansData] = await Promise.all([getSubscription(), getBillingPlans()]);
      subscription = subData;
      billingPlans = plansData;
    } catch (err) {
      handleError(err, {
        operation: 'Load billing information',
        component: 'UsagePage',
        toast: 'Failed to load billing information',
      });
    } finally {
      billingLoading = false;
    }
  }

  async function handleUpgrade(plan: BillingPlanInfo, billingCycle: 'monthly' | 'annual') {
    if (creatingCheckout) return;

    creatingCheckout = true;
    try {
      const priceId =
        billingCycle === 'monthly' ? plan.stripe_price_monthly : plan.stripe_price_annual;

      if (!priceId) {
        throw new Error('Price ID not available for this plan');
      }

      const result = await createCheckoutSession({
        price_id: priceId,
        plan_tier: plan.tier as 'starter' | 'pro',
        billing_cycle: billingCycle,
      });

      window.location.href = result.url;
    } catch (err) {
      handleError(err, {
        operation: 'Create checkout session',
        component: 'UsagePage',
        meta: { plan: plan.tier, billingCycle },
        toast: 'Failed to start checkout',
      });
    } finally {
      creatingCheckout = false;
    }
  }

  async function handleManageBilling() {
    try {
      const result = await createPortalSession();
      window.location.href = result.url;
    } catch (err) {
      handleError(err, {
        operation: 'Open billing portal',
        component: 'UsagePage',
        toast: 'Failed to open billing portal',
      });
    }
  }

  onMount(() => {
    loadStats();
    loadBilling();

    const params = new URLSearchParams(window.location.search);
    if (params.get('success') === 'true') {
      checkoutSuccess = true;
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('canceled') === 'true') {
      checkoutCanceled = true;
      window.history.replaceState({}, '', window.location.pathname);
    }
  });
</script>

<PageMeta route="settings-usage" />

<div class="space-y-6">
  <CheckoutAlert success={checkoutSuccess} canceled={checkoutCanceled} />

  {#if !billingLoading && billingPlans.length === 0}
    <div class="alert alert-info">
      <Info class="w-5 h-5" />
      <div>
        <h3 class="font-semibold">{t(m.billing_not_enabled_title)}</h3>
        <p class="text-sm">{t(m.billing_not_enabled_message)}</p>
      </div>
    </div>
  {/if}

  {#if limitInfo?.enabled}
    <SettingsCard
      id="usage-quota"
      title={t(m.settings_usage_upload_quota)}
      description={t(m.settings_usage_upload_quota_description)}
    >
      <div>
        <QuotaCard {limitInfo} {loading} />
      </div>
      <div class="flex justify-between items-center mb-3">
        <p class="text-sm text-base-content/60">{t(m.settings_usage_stats_description)}</p>
        <a href="/app/stats" class="btn btn-sm btn-ghost gap-2">
          <TrendingUp class="w-4 h-4" />
          {t(m.settings_usage_view_analytics)}
        </a>
      </div>
    </SettingsCard>
  {/if}

  {#if billingLoading}
    <SettingsCard
      title={t(m.billing_current_plan)}
      description={t(m.billing_current_plan_description)}
    >
      <div class="flex items-center justify-center py-8">
        <span class="loading loading-spinner loading-lg"></span>
      </div>
    </SettingsCard>
  {:else}
    {#if subscription && subscription.plan_tier !== 'free'}
      <SettingsCard
        id="usage-subscription"
        title={t(m.billing_current_subscription)}
        description={t(m.billing_current_subscription_description)}
      >
        <div class="mt-4">
          <SubscriptionDetailsCard {subscription} onManageBilling={handleManageBilling} />
        </div>
      </SettingsCard>
    {/if}

    {#if billingPlans.length > 0}
      <SettingsCard
        id="usage-plans"
        title={t(m.billing_available_plans)}
        description={t(m.billing_available_plans_description)}
      >
        <div class="mt-4 space-y-4">
          <div
            class="flex items-center gap-2 justify-center bg-base-300/80 w-fit mx-auto p-2 rounded"
          >
            <button
              class="btn btn-sm {selectedCycle === 'monthly' ? 'btn-primary' : ''}"
              onclick={() => (selectedCycle = 'monthly')}
            >
              {t(m.billing_cycle_monthly)}
            </button>
            <button
              class="btn btn-sm {selectedCycle === 'annual' ? 'btn-primary' : ''}"
              onclick={() => (selectedCycle = 'annual')}
            >
              {t(m.billing_cycle_annual)}
            </button>
          </div>
          <div class="grid gap-4 md:grid-cols-3">
            {#each purchasablePlans as plan}
              <PlanCard
                {plan}
                {creatingCheckout}
                displayCycle={selectedCycle}
                onUpgrade={handleUpgrade}
              />
            {/each}
          </div>

          {#if showSponsorBanner}
            <SponsorBanner isSponsor={subscription?.is_sponsor || false} />
          {/if}
        </div>
      </SettingsCard>
    {/if}
  {/if}

  {#if !stats?.enabled && !loading}
    <div class="alert alert-info">
      <BarChart3 class="w-5 h-5" />
      <span>{m.settings_usage_analyticsDisabled()}</span>
    </div>
  {/if}

  <SettingsCard
    id="usage-storage"
    title={m.settings_usage_storageTitle()}
    description={m.settings_usage_storageDescription()}
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        Icon={Image}
        title={m.settings_usage_totalImages()}
        value={stats ? formatNumber(stats.storage.total_images) : '---'}
        description={m.settings_usage_acrossAllAlbums()}
        color="primary"
        {loading}
      />

      <StatCard
        Icon={HardDrive}
        title={m.settings_usage_storageUsed()}
        value={stats ? formatBytes(stats.storage.total_bytes) : '---'}
        description={limitInfo?.enabled
          ? `${limitInfo.plan} plan`
          : m.settings_usage_unlimitedStorage()}
        color="secondary"
        {loading}
      />
    </div>
  </SettingsCard>

  <SettingsCard
    id="usage-bandwidth"
    title={m.settings_usage_bandwidthTitle()}
    description={m.settings_usage_bandwidthDescription()}
  >
    <div class="grid gap-4 md:grid-cols-2 mt-4">
      <StatCard
        Icon={TrendingUp}
        title={m.settings_usage_bandwidthUsed()}
        value={stats ? formatBytes(stats.bandwidth.total_bytes) : '---'}
        description={m.settings_usage_lastNDays({ days: 30 })}
        color="accent"
        {loading}
      />

      <StatCard
        Icon={BarChart3}
        title={m.settings_usage_requests()}
        value={stats ? formatNumber(stats.requests.total_count) : '---'}
        description={m.settings_usage_lastNDays({ days: 30 })}
        color="info"
        {loading}
      />
    </div>

    {#if stats?.bandwidth.by_day && stats.requests.by_day}
      <div class="grid gap-4 md:grid-cols-2 mt-6">
        <div>
          <h4 class="font-semibold mb-3">{m.settings_usage_bandwidthTitle()}</h4>
          <UsageChart
            data={stats.bandwidth.by_day.map((d) => ({ date: d.date, value: d.bytes }))}
            metric="bandwidth"
            {loading}
          />
        </div>

        <div>
          <h4 class="font-semibold mb-3">{m.settings_usage_requests()}</h4>
          <UsageChart
            data={stats.requests.by_day.map((d) => ({ date: d.date, value: d.count }))}
            metric="requests"
            {loading}
          />
        </div>
      </div>
    {/if}
  </SettingsCard>
</div>
