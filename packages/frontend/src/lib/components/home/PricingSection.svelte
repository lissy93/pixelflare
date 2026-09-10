<script lang="ts">
  import { Check, X, TriangleAlert, DollarSign, ChevronDown, Telescope } from '@lucide/svelte';
  import { LINKS } from '@pixflare/config';
  import { browser } from '$app/environment';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import { t, m } from '$lib/utils/language';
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
    badge?: string;
    planKey: keyof PlanAvailability;
  }

  interface CostItem {
    service: string;
    free: string;
    starter: string;
    pro: string;
    selfHosted: string;
  }

  const subscriptionCost: CostItem = {
    service: t(m.home_pricing_cost_service_subscription),
    free: '$0',
    starter: '$5',
    pro: '$25',
    selfHosted: '$0',
  };

  const cloudflareCosts: CostItem[] = [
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

  const tiers: PricingTier[] = [
    {
      name: t(m.home_pricing_plan_free),
      price: '$0',
      period: t(m.home_pricing_free_period),
      description: t(m.home_pricing_free_description),
      features: [t(m.home_pricing_free_no_compression), t(m.home_pricing_free_edge_limit)],
      cta: t(m.home_pricing_cta_free),
      ctaLink: '/app',
      planKey: 'free',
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
      planKey: 'starter',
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
      badge: t(m.home_pricing_badge_most_popular),
      planKey: 'pro',
    },
    {
      name: t(m.home_pricing_plan_self_hosted),
      price: '$0',
      period: t(m.home_pricing_self_hosted_period),
      description: t(m.home_pricing_self_hosted_description),
      features: [t(m.home_pricing_self_hosted_feature_1), t(m.home_pricing_self_hosted_feature_2)],
      antiFeatures: [t(m.home_pricing_self_hosted_antifeature_1)],
      cta: t(m.home_pricing_cta_self_hosted),
      ctaLink: `${LINKS.docs}/deploy`,
      selfHosted: true,
      planKey: 'selfHosted',
    },
  ];

  const planColumns: { key: keyof PlanAvailability; label: string }[] = [
    { key: 'free', label: t(m.home_pricing_feature_comparison_table_header_free) },
    { key: 'starter', label: t(m.home_pricing_feature_comparison_table_header_starter) },
    { key: 'pro', label: t(m.home_pricing_feature_comparison_table_header_pro) },
    { key: 'selfHosted', label: t(m.home_pricing_feature_comparison_table_header_self_hosted) },
  ];
</script>

<section id="pricing" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead
      num="08"
      tab={t(m.home_pricing_badge_affordable)}
      subtitle={t(m.home_pricing_subtitle)}
    >
      {#snippet title()}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html t(m.home_pricing_title, {
          transparent: `<span class="pf-hl">${t(m.home_pricing_title_transparent)}</span>`,
        })}
      {/snippet}
    </StepHead>

    <div class="pf-cells tiers">
      {#each tiers as tier, i (tier.name)}
        <div class="pf-cell tier" class:tier--popular={tier.popular}>
          {#if tier.popular && tier.badge}
            <span class="pf-tag popular">{tier.badge}</span>
          {/if}
          <h3 class="tier-name">{tier.name}</h3>
          <p class="pf-cell-text">{tier.description}</p>
          <div class="price">
            <span class="amount">{tier.price}</span>
            <span class="period">/{tier.period}</span>
          </div>

          <ul class="perks">
            {#each tier.features as feature (feature)}
              <li>
                <Check size={16} strokeWidth={2.5} class="pf-ok" />
                <span>{feature}</span>
              </li>
            {/each}
            {#if tier.antiFeatures}
              {#each tier.antiFeatures as antiFeature (antiFeature)}
                <li>
                  <TriangleAlert size={16} strokeWidth={2.5} class="pf-warn" />
                  <span>{antiFeature}</span>
                </li>
              {/each}
            {/if}
          </ul>

          <div class="note" class:note--good={!tier.selfHosted}>
            {tier.selfHosted
              ? t(m.home_pricing_self_hosted_usage_note)
              : t(m.home_pricing_no_hidden_fees)}
          </div>

          <button
            type="button"
            class="pf-btn pf-btn--sm included"
            aria-expanded={!!expandedCardFeatures[i]}
            onclick={() => (expandedCardFeatures[i] = !expandedCardFeatures[i])}
          >
            {t(m.home_pricing_included_features)}
            <ChevronDown size={14} class={expandedCardFeatures[i] ? 'rotate-180' : ''} />
          </button>

          {#if expandedCardFeatures[i]}
            <ul class="included-list">
              {#each features as feature (feature.name)}
                {@const available = feature[tier.planKey]}
                <li class:off={!available}>
                  {#if available}
                    <Check size={12} strokeWidth={3} class="pf-ok" />
                  {:else}
                    <X size={12} strokeWidth={3} class="pf-no" />
                  {/if}
                  <span>{feature.name}</span>
                </li>
              {/each}
            </ul>
          {/if}

          <a href={tier.ctaLink} class="pf-btn choose" class:pf-btn--primary={tier.popular}>
            {tier.cta}
          </a>
        </div>
      {/each}
    </div>

    <div class="tables">
      <div class="pf-sheet expander">
        <button
          type="button"
          class="expander-head"
          onclick={toggleFeatureComparison}
          aria-expanded={expandedFeatureComparison}
        >
          <span class="pf-icon pf-icon--sky"><Telescope size={18} strokeWidth={2.25} /></span>
          <span class="expander-title">{t(m.home_pricing_feature_comparison_title)}</span>
          <ChevronDown
            size={20}
            class="chev {expandedFeatureComparison ? 'rotate-180' : ''}"
            aria-hidden="true"
          />
        </button>
        {#if expandedFeatureComparison}
          <div class="expander-body">
            <div class="scroll">
              <table>
                <thead>
                  <tr>
                    <th class="start"
                      >{t(m.home_pricing_feature_comparison_table_header_feature)}</th
                    >
                    {#each planColumns as col (col.key)}
                      <th>{col.label}</th>
                    {/each}
                  </tr>
                </thead>
                <tbody>
                  {#each features as feature (feature.name)}
                    <tr>
                      <td class="start">{feature.name}</td>
                      {#each planColumns as col (col.key)}
                        <td>
                          {#if feature[col.key]}
                            <Check size={18} strokeWidth={2.5} class="pf-ok" />
                          {:else}
                            <X size={18} strokeWidth={2.5} class="pf-no" />
                          {/if}
                        </td>
                      {/each}
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
            <p class="fine">{t(m.home_pricing_feature_comparison_note_1)}</p>
            <p class="fine">{t(m.home_pricing_feature_comparison_note_2)}</p>
          </div>
        {/if}
      </div>

      <div class="pf-sheet expander">
        <button
          type="button"
          class="expander-head"
          onclick={toggleCostBreakdown}
          aria-expanded={expandedCostBreakdown}
        >
          <span class="pf-icon pf-icon--sky"><DollarSign size={18} strokeWidth={2.25} /></span>
          <span class="expander-title">{t(m.home_pricing_cost_breakdown_title)}</span>
          <ChevronDown
            size={20}
            class="chev {expandedCostBreakdown ? 'rotate-180' : ''}"
            aria-hidden="true"
          />
        </button>
        {#if expandedCostBreakdown}
          <div class="expander-body">
            <div class="scroll">
              <table class="costs">
                <thead>
                  <tr>
                    <th class="start">{t(m.home_pricing_cost_breakdown_table_header_service)}</th>
                    <th>{t(m.home_pricing_cost_breakdown_table_header_free)}</th>
                    <th>{t(m.home_pricing_cost_breakdown_table_header_starter)}</th>
                    <th>{t(m.home_pricing_cost_breakdown_table_header_pro)}</th>
                    <th>{t(m.home_pricing_cost_breakdown_table_header_self_hosted)}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="subscription">
                    <td class="start">{subscriptionCost.service}</td>
                    <td class="good">{subscriptionCost.free}</td>
                    <td>{subscriptionCost.starter}</td>
                    <td>{subscriptionCost.pro}</td>
                    <td class="good">{subscriptionCost.selfHosted}</td>
                  </tr>
                  {#each cloudflareCosts as cost (cost.service)}
                    <tr>
                      <td class="start">{cost.service}</td>
                      <td class="good">{cost.free}</td>
                      <td class="good">{cost.starter}</td>
                      <td class="good">{cost.pro}</td>
                      <td class={cost.selfHosted === '$0' ? 'good' : 'paid'}>{cost.selfHosted}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
            <p class="fine">{t(m.home_pricing_cost_breakdown_note_0)}</p>
            <p class="fine">{t(m.home_pricing_cost_breakdown_note_1)}</p>
            <p class="fine">{t(m.home_pricing_cost_breakdown_note_2)}</p>
          </div>
        {/if}
      </div>
    </div>
  </div>
</section>

<style>
  .tiers {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-bottom: 1.5rem;
    overflow: visible;
  }

  .tier {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }

  .tier--popular {
    background: color-mix(in srgb, var(--pf-sky) 28%, var(--pf-paper));
  }

  .popular {
    position: absolute;
    top: -0.9rem;
    inset-inline-start: 50%;
    transform: translateX(-50%);
  }

  :global([dir='rtl']) .popular {
    transform: translateX(50%);
  }

  .tier-name {
    font-size: 1.3rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin: 0.25rem 0 0;
  }

  .tier .pf-cell-text {
    margin: 0;
  }

  .price {
    display: flex;
    align-items: baseline;
    gap: 0.3rem;
    margin-block: 0.4rem 0.2rem;
  }

  .amount {
    font-size: 2.4rem;
    font-weight: 900;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  .period {
    font-size: 0.85rem;
    color: var(--pf-paper-muted);
  }

  .perks {
    display: grid;
    align-content: start;
    gap: 0.45rem;
    margin: 0.25rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.85rem;
    flex: 1;
  }

  .perks li,
  .included-list li {
    display: flex;
    align-items: flex-start;
    gap: 0.45rem;
  }

  .perks li :global(svg),
  .included-list li :global(svg) {
    flex: none;
    margin-top: 0.15rem;
  }

  .note {
    font-size: 0.8rem;
    font-weight: 700;
    color: var(--pf-paper-muted);
    margin-top: 0.5rem;
  }

  .note--good {
    color: var(--pf-green);
  }

  .included {
    width: 100%;
    box-shadow: none;
  }

  .included :global(svg) {
    transition: transform 200ms ease;
  }

  .included-list {
    display: grid;
    gap: 0.3rem;
    margin: 0;
    padding: 0.5rem 0.25rem;
    list-style: none;
    font-size: 0.78rem;
    max-height: 11rem;
    overflow-y: auto;
    color: var(--pf-paper-muted);
  }

  .included-list .off {
    opacity: 0.55;
  }

  .choose {
    width: 100%;
    margin-top: 0.25rem;
  }

  .tables {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.5rem;
    align-items: start;
  }

  .expander {
    overflow: hidden;
  }

  .expander-head {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    width: 100%;
    padding: 1rem 1.25rem;
    background: transparent;
    border: 0;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .expander-head:hover {
    background: color-mix(in srgb, var(--pf-sky) 25%, var(--pf-paper));
  }

  .expander-head:focus-visible {
    outline: 3px solid var(--pf-yellow);
    outline-offset: -3px;
  }

  .expander-title {
    flex: 1;
    font-weight: 700;
    font-size: 0.95rem;
  }

  .expander-head :global(.chev) {
    transition: transform 200ms ease;
    color: var(--pf-paper-muted);
  }

  .expander-body {
    border-top: var(--pf-line) solid var(--pf-ink);
    padding: 1rem 1.25rem 1.25rem;
  }

  .scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }

  th,
  td {
    padding: 0.6rem 0.5rem;
    text-align: center;
    border-bottom: 1px solid var(--pf-paper-line);
    white-space: nowrap;
  }

  th {
    font-weight: 700;
    border-bottom: var(--pf-line) solid var(--pf-ink);
  }

  .start {
    text-align: start;
    white-space: normal;
  }

  td :global(svg) {
    display: inline-block;
    vertical-align: middle;
  }

  .costs td:not(.start) {
    font-family: var(--pf-mono);
    font-variant-numeric: tabular-nums;
  }

  .subscription {
    background: color-mix(in srgb, var(--pf-sky) 30%, var(--pf-paper));
    font-weight: 700;
  }

  .good {
    color: var(--pf-green);
  }

  .paid {
    color: var(--pf-amber);
    font-weight: 700;
  }

  .fine {
    font-size: 0.78rem;
    color: var(--pf-paper-muted);
    margin: 0.6rem 0 0;
    line-height: 1.5;
  }

  @media (max-width: 1100px) {
    .tiers {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .tables {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 600px) {
    .tiers {
      grid-template-columns: 1fr;
    }
  }
</style>
