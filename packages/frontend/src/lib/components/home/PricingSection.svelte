<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Check, Zap, TriangleAlert, DollarSign, ChevronDown, Telescope } from 'lucide-svelte';
  import '$lib/styles/card-base.css';

  let expandedCostBreakdown = $state(false);
  let expandedFeatureComparison = $state(false);
  const expandedCardFeatures = $state<Record<number, boolean>>({});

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

  const cloudfareCosts: CostItem[] = [
    { service: 'R2 Storage', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.45' },
    { service: 'KV Cache', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.50' },
    { service: 'D1 Queries', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.10' },
    { service: 'Durable Objects', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.10' },
    { service: 'Bandwidth', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0' },
    { service: 'Workers Compute', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.30' },
    { service: 'Workers Requests', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.20' },
    { service: 'Workers Paid Plan', free: '$0', starter: '$0', pro: '$0', selfHosted: '$5.00' },
    { service: 'D1 Database', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.05' },
    { service: 'Queues', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.40' },
    { service: 'AI Inference', free: '$0', starter: '$0', pro: '$0', selfHosted: '$1.10' },
    { service: 'Analytics Engine', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.30' },
    { service: 'Image Resizing', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.40' },
    { service: 'Rate Limiting', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.80' },
    { service: 'Cache Reserve', free: '$0', starter: '$0', pro: '$0', selfHosted: '$1.00' },
    { service: 'Logpush', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0' },
    { service: 'Pages Hosting', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0' },
    { service: 'Domain', free: '$0', starter: '$0', pro: '$0', selfHosted: '~$5' },
    { service: 'DNS', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0' },
    { service: 'WAF', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0.60' },
    { service: 'SSL/TLS', free: '$0', starter: '$0', pro: '$0', selfHosted: '$0' },
  ];

  const features = [
    'No compression',
    'Images never expire',
    'Image editor',
    'Real-time stats',
    'Custom domains',
    'Automated backups',
    'Full API access',
    'Complete audit log',
    'Deep search',
    'Public/private images',
    'Organizational features',
    'Multi-language support',
    'Secure SSO sign in',
    'Resize transformations',
    'High-performance edge cache',
    'Embed anywhere',
    'Powerful web UI',
    'Image analytics',
  ];

  const allTiers: PricingTier[] = [
    {
      name: 'Free',
      price: '$0',
      period: 'forever',
      description: 'Perfect for personal projects',
      features: ['All features included', 'Max 100 images on edge', 'Community support'],
      cta: 'Get Started Free',
      ctaLink: '/app',
      color: 'sky-500',
    },
    {
      name: 'Starter',
      price: '$5',
      period: 'per month',
      description: 'For growing projects',
      features: ['All features included', '500 images on edge', 'Email support'],
      cta: 'Start Starter Plan',
      ctaLink: '/app',
      color: 'sky-500',
    },
    {
      name: 'Pro',
      price: '$25',
      period: 'per month',
      description: 'For power users and teams',
      features: ['All features included', 'Unlimited images on edge', 'Priority support'],
      cta: 'Start Pro Plan',
      ctaLink: '/app',
      popular: true,
      color: 'sky-400',
      badge: 'MOST POPULAR',
    },
    {
      name: 'Self-Hosted',
      price: '$0',
      period: 'from us',
      description: 'For technical teams with DevOps resources',
      features: ['Unlimited images', 'Community support'],
      antiFeatures: ['Some technical expertise required'],
      cta: 'View Setup Guide',
      ctaLink: 'https://pixelflare.cc/docs/deploy',
      selfHosted: true,
      color: 'sky-500',
    },
  ];

  const enterpriseTier: PricingTier = {
    name: 'Enterprise',
    price: 'Custom',
    period: 'contact us',
    description: 'White-glove service for large organizations',
    features: [
      'Dedicated infrastructure',
      'Custom SLA guarantees',
      'Dedicated support engineer',
      'Advanced security & compliance',
      'Custom integrations',
      'Volume discounts',
      'On-premise deployment options',
      'Training & onboarding',
    ],
    cta: 'Contact Sales',
    ctaLink: '/contact',
    color: 'sky-500',
    hideSection: true,
  };
</script>

<section
  id="pricing"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-100 to-base-200"
>
  <div class="container mx-auto px-4">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-12" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 rounded-full mb-3">
          <Zap size={14} class="text-sky-500" />
          <span class="text-xs font-medium text-sky-500 uppercase tracking-wider"
            >Genuinely affordable</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Simple, <span class="text-sky-500">transparent</span> pricing
        </h2>
        <p class="text-base text-base-content/70 max-w-2xl mx-auto">
          Start free, scale as you grow. No hidden fees, no surprises.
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
              : 'border-base-300/50'} relative opacity-0"
            use:scrollReveal={{ duration: 600, delay: i * 100 }}
          >
            {#if tier.popular && tier.badge}
              <div
                class="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-sky-400 text-white text-xs font-semibold rounded-full"
              >
                {tier.badge}
              </div>
            {/if}

            <div class="card-body p-6">
              <h3 class="text-xl font-bold mb-1">{tier.name}</h3>
              <p class="text-xs text-base-content/60 mb-1">{tier.description}</p>

              <div class="mb-4">
                <div class="flex items-baseline gap-2">
                  <span class="text-3xl font-bold">{tier.price}</span>
                  <span class="text-sm text-base-content/60">/{tier.period}</span>
                </div>
              </div>

              <ul class="space-y-2 mb-6 flex-1">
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

              {#if tier.selfHosted}
                <div class="mb-4 text-xs text-base-content/60">
                  <div class="font-semibold mb-1">Pay just the Cloudflare usage you use</div>
                </div>
              {:else}
                <div class="mb-4 text-xs">
                  <div class="font-semibold text-success">No hidden fees</div>
                </div>
              {/if}

              <button
                onclick={() => (expandedCardFeatures[i] = !expandedCardFeatures[i])}
                class="btn btn-sm w-full mb-3"
              >
                Included features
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
                    <div class="flex items-center gap-1.5 text-base-content/60">
                      <Check size={12} class="text-success flex-shrink-0" />
                      <span>{feature}</span>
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
            onclick={() => (expandedFeatureComparison = !expandedFeatureComparison)}
            class="w-full cursor-pointer hover:bg-base-200/50 transition-all p-4 flex items-center justify-between"
          >
            <div class="flex items-center gap-3">
              <Telescope size={20} class="text-sky-400" />
              <span class="font-semibold text-sm">View full feature comparison</span>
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
                      <th class="text-left py-3 px-2 font-semibold">Feature</th>
                      <th class="text-center py-3 px-2 font-semibold">Free</th>
                      <th class="text-center py-3 px-2 font-semibold">Starter</th>
                      <th class="text-center py-3 px-2 font-semibold">Pro</th>
                      <th class="text-center py-3 px-2 font-semibold">Self-Hosted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each features as feature, i}
                      <tr class="border-b border-base-300/50 {i % 2 === 0 ? 'bg-base-200/30' : ''}">
                        <td class="py-2.5 px-2">{feature}</td>
                        {#each [0, 1, 2, 3] as _}
                          <td class="text-center py-2.5 px-2"
                            ><Check size={18} class="text-success inline-block" /></td
                          >
                        {/each}
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
              <p class="text-xs text-base-content/50 italic mt-1">
                All plans include every feature out-of-the-box. No artificial limitations or
                paywalls!
              </p>
              <p class="text-xs text-base-content/50 italic mt-1">
                Note: On the self-hosted plan, some additional setup may be needed for some features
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
            onclick={() => (expandedCostBreakdown = !expandedCostBreakdown)}
            class="w-full cursor-pointer hover:bg-base-200/50 transition-all p-4 flex items-center justify-between"
          >
            <div class="flex items-center gap-3">
              <DollarSign size={20} class="text-sky-400" />
              <span class="font-semibold text-sm"
                >View detailed cost breakdown (infrastructure)</span
              >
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
                      <th class="text-left py-3 px-2 font-semibold">Service</th>
                      <th class="text-right py-3 px-2 font-semibold">Free</th>
                      <th class="text-right py-3 px-2 font-semibold">Starter</th>
                      <th class="text-right py-3 px-2 font-semibold">Pro</th>
                      <th class="text-right py-3 px-2 font-semibold">Self-Hosted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {#each cloudfareCosts as cost, i}
                      <tr class="border-b border-base-300/50 {i % 2 === 0 ? 'bg-base-200/30' : ''}">
                        <td class="py-2.5 px-2">{cost.service}</td>
                        <td class="text-right py-2.5 px-2 font-mono text-success">{cost.free}</td>
                        <td class="text-right py-2.5 px-2 font-mono text-success">{cost.starter}</td
                        >
                        <td class="text-right py-2.5 px-2 font-mono text-success">{cost.pro}</td>
                        <td
                          class="text-right py-2.5 px-2 font-mono {cost.selfHosted === '$0'
                            ? 'text-success'
                            : 'text-warning font-semibold'}">{cost.selfHosted}</td
                        >
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
              <p class="text-xs text-base-content/50 italic mt-1">
                * Estimated costs based on 100k images with typical usage patterns.
              </p>
              <p class="text-xs text-base-content/50 italic mt-1">
                Average monthly costs will usually be around ~$6 for a small instance. And costs
                will be lower for fewer images or lighter usage. Some features can be disabled to
                reduce costs further. The docs outline how to do this in more detail :)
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
