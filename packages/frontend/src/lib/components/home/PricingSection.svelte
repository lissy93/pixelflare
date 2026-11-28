<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Check, X, Zap, TriangleAlert, DollarSign, ChevronDown, Telescope } from '@lucide/svelte';
  import '$lib/styles/card-base.css';
  import { t, m } from '$lib/utils/language';
  import { browser } from '$app/env';
  import { PLAN_AVAILABILITY, type PlanAvailability } from '$lib/utils/pricing';

  let expandedCostBreakdown = $state(false);
  let expandedFeatureComparison = $state(false);
  const expandedCardFeatures = $state<Record<number, boolean>>({});

  const isLargeScreen = () => browser && window.innerWidth >= 1280;

  function toggleFeatureComparison() {
    expandedFeatureComparison = !expandedFeatureComparison;
    if (isLargeScreen()) expandedCostBreakdown = expandedFeatureComparison;
  }

  function toggleCostBreakdown() {
    expandedCostBreakdown = !expandedCostBreakdown;
    if (isLargeScreen()) expandedFeatureComparison = expandedCostBreakdown;
  }

  interface FeatureAvailability extends PlanAvailability {
    name: string;
  }

  interface PricingTier {
    name: string;
    price: string;
    period: string;
    description: string;
    features: string[];
    antiFeatures?: string[];
    cta: string;
    ctaLink: string;
    popular?: boolean;
    selfHosted?: boolean;
    color: string;
    badge?: string;
    hideSection?: boolean;
  }

  interface CostItem {
    service: string;
    free: string;
    starter: string;
    pro: string;
    selfHosted: string;
  }

  const getBtnClasses = (tier: PricingTier) => {
    if (tier.selfHosted)
      return 'btn btn-sm border-2 bg-sky-400/10 hover:bg-sky-400/20 border-sky-500 border-0';
    return tier.popular
      ? 'btn btn-lg bg-sky-400 hover:bg-sky-500 text-white border-0'
      : 'btn btn-sm bg-sky-500 hover:bg-sky-600 text-white border-0';
  };

  const subscriptionCost: CostItem = {
    service: t(m.home_pricing_cost_service_subscription),
    free: '$0',
    starter: '$5',
    pro: '$25',
    selfHosted: '$0',
  };

  const cloudfareCosts: CostItem[] = [
    {
      service: t(m.home_pricing_cost_service_r2_storage),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.45',
    },
    {
      service: t(m.home_pricing_cost_service_kv_cache),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.50',
    },
    {
      service: t(m.home_pricing_cost_service_d1_queries),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.10',
    },
    {
      service: t(m.home_pricing_cost_service_durable_objects),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.10',
    },
    {
      service: t(m.home_pricing_cost_service_bandwidth),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0',
    },
    {
      service: t(m.home_pricing_cost_service_workers_compute),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.30',
    },
    {
      service: t(m.home_pricing_cost_service_workers_requests),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.20',
    },
    {
      service: t(m.home_pricing_cost_service_workers_paid_plan),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$5.00',
    },
    {
      service: t(m.home_pricing_cost_service_d1_database),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.05',
    },
    {
      service: t(m.home_pricing_cost_service_queues),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.40',
    },
    {
      service: t(m.home_pricing_cost_service_ai_inference),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$1.10',
    },
    {
      service: t(m.home_pricing_cost_service_analytics_engine),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.30',
    },
    {
      service: t(m.home_pricing_cost_service_image_resizing),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.40',
    },
    {
      service: t(m.home_pricing_cost_service_rate_limiting),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.80',
    },
    {
      service: t(m.home_pricing_cost_service_cache_reserve),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$1.00',
    },
    {
      service: t(m.home_pricing_cost_service_logpush),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0',
    },
    {
      service: t(m.home_pricing_cost_service_pages_hosting),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0',
    },
    {
      service: t(m.home_pricing_cost_service_domain),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '~$5',
    },
    {
      service: t(m.home_pricing_cost_service_dns),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0',
    },
    {
      service: t(m.home_pricing_cost_service_waf),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0.60',
    },
    {
      service: t(m.home_pricing_cost_service_ssl_tls),
      free: '$0',
      starter: '$0',
      pro: '$0',
      selfHosted: '$0',
    },
  ];

  const features: FeatureAvailability[] = [
    { name: t(m.home_pricing_feature_no_compression), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_never_expire), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_image_editor), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_real_time_stats), ...PLAN_AVAILABILITY.PAID },
    { name: t(m.home_pricing_feature_custom_domains), ...PLAN_AVAILABILITY.PAID },
    { name: t(m.home_pricing_feature_automated_backups), ...PLAN_AVAILABILITY.PAID },
    { name: t(m.home_pricing_feature_full_api_access), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_complete_audit_log), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_deep_search), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_public_private_images), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_organizational_features), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_multi_language_support), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_secure_sso_sign_in), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_resize_transformations), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_high_performance_edge_cache), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_embed_anywhere), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_powerful_web_ui), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_image_analytics), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_ai_tagging), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_encrypted_images), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_easy_export), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_sharable_libraries), ...PLAN_AVAILABILITY.ALL },
    { name: t(m.home_pricing_feature_zero_lock_in), ...PLAN_AVAILABILITY.ALL },
  ];

  const allTiers: PricingTier[] = [
    {
      name: t(m.home_pricing_plan_free),
      price: '$0',
      period: t(m.home_pricing_free_period),
      description: t(m.home_pricing_free_description),
      features: [t(m.home_pricing_free_no_compression), t(m.home_pricing_free_edge_limit)],
      cta: t(m.home_pricing_cta_free),
      ctaLink: '/app',
      color: 'sky-500',
    },
    {
      name: t(m.home_pricing_plan_starter),
      price: '$5',
      period: t(m.home_pricing_starter_period),
      description: t(m.home_pricing_starter_description),
      features: [
        t(m.home_pricing_starter_all_free_features),
        t(m.home_pricing_starter_edge_limit),
        t(m.home_pricing_starter_custom_domain),
        t(m.home_pricing_starter_real_time_stats),
        t(m.home_pricing_starter_s3_backups),
      ],
      cta: t(m.home_pricing_cta_starter),
      ctaLink: '/app',
      color: 'sky-500',
    },
    {
      name: t(m.home_pricing_plan_pro),
      price: '$25',
      period: t(m.home_pricing_pro_period),
      description: t(m.home_pricing_pro_description),
      features: [
        t(m.home_pricing_pro_all_starter_features),
        t(m.home_pricing_pro_edge_limit),
        t(m.home_pricing_pro_ultra_performance),
        t(m.home_pricing_pro_sla_guarantees),
        t(m.home_pricing_pro_dedicated_support),
        t(m.home_pricing_pro_bulk_operations),
      ],
      cta: t(m.home_pricing_cta_pro),
      ctaLink: '/app',
      popular: true,
      color: 'sky-400',
      badge: t(m.home_pricing_badge_most_popular),
    },
    {
      name: t(m.home_pricing_plan_self_hosted),
      price: '$0',
      period: t(m.home_pricing_self_hosted_period),
      description: t(m.home_pricing_self_hosted_description),
      features: [t(m.home_pricing_self_hosted_feature_1), t(m.home_pricing_self_hosted_feature_2)],
      antiFeatures: [t(m.home_pricing_self_hosted_antifeature_1)],
      cta: t(m.home_pricing_cta_self_hosted),
      ctaLink: 'https://pixelflare.cc/docs/deploy',
      selfHosted: true,
      color: 'sky-500',
    },
  ];

  const enterpriseTier: PricingTier = {
    name: t(m.home_pricing_plan_enterprise),
    price: t(m.home_pricing_enterprise_price),
    period: t(m.home_pricing_enterprise_period),
    description: t(m.home_pricing_enterprise_description),
    features: [
      t(m.home_pricing_enterprise_feature_1),
      t(m.home_pricing_enterprise_feature_2),
      t(m.home_pricing_enterprise_feature_3),
      t(m.home_pricing_enterprise_feature_4),
      t(m.home_pricing_enterprise_feature_5),
      t(m.home_pricing_enterprise_feature_6),
      t(m.home_pricing_enterprise_feature_7),
      t(m.home_pricing_enterprise_feature_8),
    ],
    cta: t(m.home_pricing_cta_enterprise),
    ctaLink: '/contact',
    color: 'sky-500',
    hideSection: true,
  };
</script>

<section
  id="pricing"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-12" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 rounded-full mb-3">
          <Zap size={14} class="text-sky-500" />
          <span class="text-xs font-medium text-sky-500 uppercase tracking-wider">
            {t(m.home_pricing_badge_affordable)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html t(m.home_pricing_title, {
            transparent: `<span class="text-sky-500">${t(m.home_pricing_title_transparent)}</span>`,
          })}
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          {t(m.home_pricing_subtitle)}
        </p>
      </div>

      <!-- All Pricing Tiers -->
      <div
        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.pricing-card', duration: 600 }}
      >
        {#each allTiers as tier, i}
          <div
            class="pricing-card card-base bg-base-100 border {tier.popular
              ? 'border-sky-400/50 ring-2 ring-sky-400/20'
              : 'border-base-300/50'} relative opacity-0 flex flex-col"
            use:scrollReveal={{ duration: 600, delay: i * 100 }}
          >
            {#if tier.popular && tier.badge}
              <div
                class="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-sky-400 text-white text-xs font-semibold rounded-full"
              >
                {tier.badge}
              </div>
            {/if}

            <div class="card-body p-6 flex flex-col flex-1">
              <!-- Top content wrapper with flex-1 -->
              <div class="flex-1">
                <h3 class="text-xl font-bold mb-1">{tier.name}</h3>
                <p class="text-xs text-base-content/60 mb-1">{tier.description}</p>

                <div class="mb-4">
                  <div class="flex items-baseline gap-2">
                    <span class="text-3xl font-bold">{tier.price}</span>
                    <span class="text-sm text-base-content/60">/{tier.period}</span>
                  </div>
                </div>

                <ul class="space-y-2">
                  {#each tier.features as feature}
                    <li class="flex items-start gap-2">
                      <Check size={16} class="text-success flex-shrink-0 mt-0.5" />
                      <span class="text-xs">{feature}</span>
                    </li>
                  {/each}
                  {#if tier.antiFeatures}
                    {#each tier.antiFeatures as antiFeature}
                      <li class="flex items-start gap-2">
                        <TriangleAlert size={16} class="text-warning flex-shrink-0 mt-0.5" />
                        <span class="text-xs">{antiFeature}</span>
                      </li>
                    {/each}
                  {/if}
                </ul>
              </div>

              {#if tier.selfHosted}
                <div class="mb-4 text-xs text-base-content/60">
                  <div class="font-semibold mb-1">{t(m.home_pricing_self_hosted_usage_note)}</div>
                </div>
              {:else}
                <div class="mb-4 text-xs">
                  <div class="font-semibold text-success">{t(m.home_pricing_no_hidden_fees)}</div>
                </div>
              {/if}

              <button
                onclick={() => (expandedCardFeatures[i] = !expandedCardFeatures[i])}
                class="btn btn-sm w-full mb-3"
              >
                {t(m.home_pricing_included_features)}
                <ChevronDown
                  size={14}
                  class="transition-transform duration-300 {expandedCardFeatures[i]
                    ? 'rotate-180'
                    : ''}"
                />
              </button>

              {#if expandedCardFeatures[i]}
                <div class="mb-4 max-h-40 overflow-y-auto text-xs space-y-1 animate-slide-down">
                  {#each features as feature}
                    {@const planKey =
                      i === 0 ? 'free' : i === 1 ? 'starter' : i === 2 ? 'pro' : 'selfHosted'}
                    {@const available = feature[planKey as keyof PlanAvailability]}
                    <div class="flex items-center gap-1.5 text-base-content/60">
                      {#if available}
                        <Check size={12} class="text-success flex-shrink-0" />
                      {:else}
                        <X size={12} class="text-error flex-shrink-0" />
                      {/if}
                      <span class:opacity-50={!available}>{feature.name}</span>
                    </div>
                  {/each}
                </div>
              {/if}

              <a href={tier.ctaLink} class="{getBtnClasses(tier)} w-full">
                {tier.cta}
              </a>
            </div>
          </div>
        {/each}
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <!-- Expandable Feature Comparison -->
        <div
          class="mb-6 card-base bg-base-100 border border-base-300/50 overflow-hidden"
          use:scrollReveal={{ duration: 600, delay: 400 }}
        >
          <button
            onclick={toggleFeatureComparison}
            class="w-full cursor-pointer hover:bg-base-200/50 transition-all p-4 flex items-center justify-between"
          >
            <div class="flex items-center gap-3">
              <Telescope size={20} class="text-sky-400" />
              <span class="font-semibold text-sm">
                {t(m.home_pricing_feature_comparison_title)}
              </span>
            </div>
            <ChevronDown
              size={20}
              class="text-base-content/60 transition-transform duration-300 {expandedFeatureComparison
                ? 'rotate-180'
                : ''}"
            />
          </button>
          {#if expandedFeatureComparison}
            <div class="px-4 pb-4 border-t border-base-300/50 pt-4 animate-slide-down">
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-base-300">
                      <th class="text-left py-3 px-2 font-semibold">
                        {t(m.home_pricing_feature_comparison_table_header_feature)}
                      </th>
                      <th class="text-center py-3 px-2 font-semibold">
                        {t(m.home_pricing_feature_comparison_table_header_free)}
                      </th>
                      <th class="text-center py-3 px-2 font-semibold">
                        {t(m.home_pricing_feature_comparison_table_header_starter)}
                      </th>
                      <th class="text-center py-3 px-2 font-semibold">
                        {t(m.home_pricing_feature_comparison_table_header_pro)}
                      </th>
                      <th class="text-center py-3 px-2 font-semibold">
                        {t(m.home_pricing_feature_comparison_table_header_self_hosted)}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each features as feature, i}
                      <tr class="border-b border-base-300/50 {i % 2 === 0 ? 'bg-base-200/30' : ''}">
                        <td class="py-2.5 px-2">{feature.name}</td>
                        <td class="text-center py-2.5 px-2">
                          {#if feature.free}
                            <Check size={18} class="text-success inline-block" />
                          {:else}
                            <X size={18} class="text-error inline-block" />
                          {/if}
                        </td>
                        <td class="text-center py-2.5 px-2">
                          {#if feature.starter}
                            <Check size={18} class="text-success inline-block" />
                          {:else}
                            <X size={18} class="text-error inline-block" />
                          {/if}
                        </td>
                        <td class="text-center py-2.5 px-2">
                          {#if feature.pro}
                            <Check size={18} class="text-success inline-block" />
                          {:else}
                            <X size={18} class="text-error inline-block" />
                          {/if}
                        </td>
                        <td class="text-center py-2.5 px-2">
                          {#if feature.selfHosted}
                            <Check size={18} class="text-success inline-block" />
                          {:else}
                            <X size={18} class="text-error inline-block" />
                          {/if}
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
              <p class="text-xs text-base-content/50 italic mt-1">
                {t(m.home_pricing_feature_comparison_note_1)}
              </p>
              <p class="text-xs text-base-content/50 italic mt-1">
                {t(m.home_pricing_feature_comparison_note_2)}
              </p>
            </div>
          {/if}
        </div>

        <!-- Expandable Cost Breakdown -->
        <div
          class="mb-6 card-base bg-base-100 border border-base-300/50 overflow-hidden"
          use:scrollReveal={{ duration: 600, delay: 450 }}
        >
          <button
            onclick={toggleCostBreakdown}
            class="w-full cursor-pointer hover:bg-base-200/50 transition-all p-4 flex items-center justify-between"
          >
            <div class="flex items-center gap-3">
              <DollarSign size={20} class="text-sky-400" />
              <span class="font-semibold text-sm">{t(m.home_pricing_cost_breakdown_title)}</span>
            </div>
            <ChevronDown
              size={20}
              class="text-base-content/60 transition-transform duration-300 {expandedCostBreakdown
                ? 'rotate-180'
                : ''}"
            />
          </button>
          {#if expandedCostBreakdown}
            <div class="px-4 pb-4 border-t border-base-300/50 pt-4 animate-slide-down">
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-base-300">
                      <th class="text-left py-3 px-2 font-semibold">
                        {t(m.home_pricing_cost_breakdown_table_header_service)}
                      </th>
                      <th class="text-right py-3 px-2 font-semibold">
                        {t(m.home_pricing_cost_breakdown_table_header_free)}
                      </th>
                      <th class="text-right py-3 px-2 font-semibold">
                        {t(m.home_pricing_cost_breakdown_table_header_starter)}
                      </th>
                      <th class="text-right py-3 px-2 font-semibold">
                        {t(m.home_pricing_cost_breakdown_table_header_pro)}
                      </th>
                      <th class="text-right py-3 px-2 font-semibold">
                        {t(m.home_pricing_cost_breakdown_table_header_self_hosted)}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <!-- Subscription Cost Row -->
                    <tr class="border-b border-base-300 bg-sky-500/10">
                      <td class="py-3 px-2 font-semibold">{subscriptionCost.service}</td>
                      <td class="text-right py-3 px-2 font-mono font-semibold text-success">
                        {subscriptionCost.free}
                      </td>
                      <td class="text-right py-3 px-2 font-mono font-semibold text-sky-500">
                        {subscriptionCost.starter}
                      </td>
                      <td class="text-right py-3 px-2 font-mono font-semibold text-sky-500">
                        {subscriptionCost.pro}
                      </td>
                      <td class="text-right py-3 px-2 font-mono font-semibold text-success">
                        {subscriptionCost.selfHosted}
                      </td>
                    </tr>

                    <!-- Infrastructure Costs -->
                    {#each cloudfareCosts as cost, i}
                      <tr class="border-b border-base-300/50 {i % 2 === 0 ? 'bg-base-200/30' : ''}">
                        <td class="py-2.5 px-2">{cost.service}</td>
                        <td class="text-right py-2.5 px-2 font-mono text-success">{cost.free}</td>
                        <td class="text-right py-2.5 px-2 font-mono text-success">
                          {cost.starter}
                        </td>
                        <td class="text-right py-2.5 px-2 font-mono text-success">{cost.pro}</td>
                        <td
                          class="text-right py-2.5 px-2 font-mono {cost.selfHosted === '$0'
                            ? 'text-success'
                            : 'text-warning font-semibold'}"
                        >
                          {cost.selfHosted}
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
              <p class="text-xs text-base-content/50 italic mt-1">
                {t(m.home_pricing_cost_breakdown_note_0)}
              </p>
              <p class="text-xs text-base-content/50 italic mt-1">
                {t(m.home_pricing_cost_breakdown_note_1)}
              </p>
              <p class="text-xs text-base-content/50 italic mt-1">
                {t(m.home_pricing_cost_breakdown_note_2)}
              </p>
            </div>
          {/if}
        </div>
      </div>

      <!-- Enterprise Tier Banner -->
      {#if !enterpriseTier.hideSection}
        <div
          class="card-base bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-sky-500/10 border border-sky-500/20"
          use:scrollReveal={{ duration: 600, delay: 500 }}
        >
          <div class="card-body p-8">
            <div
              class="flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div class="flex-1">
                <h3 class="text-2xl font-bold mb-2">{enterpriseTier.name}</h3>
                <p class="text-base-content/60 mb-4">{enterpriseTier.description}</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {#each enterpriseTier.features as feature}
                    <div class="flex items-center gap-2">
                      <Check size={16} class="text-success flex-shrink-0" />
                      <span class="text-sm">{feature}</span>
                    </div>
                  {/each}
                </div>
              </div>
              <div class="flex flex-col items-start md:items-end gap-4">
                <div class="text-right">
                  <div class="text-3xl font-bold mb-1">{enterpriseTier.price}</div>
                  <div class="text-sm text-base-content/60">{enterpriseTier.period}</div>
                </div>
                <a
                  href={enterpriseTier.ctaLink}
                  class="btn btn-lg bg-sky-500 hover:bg-sky-600 text-white border-0"
                >
                  {enterpriseTier.cta}
                </a>
              </div>
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
</section>

<style>
  .animate-slide-down {
    animation: slideDown 0.3s ease-out;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .animate-slide-down {
      animation: none;
    }
  }
</style>
