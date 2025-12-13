<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Globe, ShieldCheck, Sparkles, TrendingUp, Zap, Shield, Layers } from 'lucide-svelte';

  const features = [
    {
      icon: Globe,
      title: 'Global Performance',
      description:
        'Images served from 300+ edge locations worldwide. Sub-50ms latency for 95% of users.',
    },
    {
      icon: ShieldCheck,
      title: 'Reliability & Permanence',
      description:
        'Images never disappear. Guaranteed 99.99% uptime and permanent immutable storage with no link rot.',
    },
    {
      icon: Sparkles,
      title: 'Lossless Quality',
      description:
        'Smart compression without visual degradation. Automatic format optimization (AVIF, WebP).',
    },
    {
      icon: TrendingUp,
      title: 'Infinite Scalability',
      description:
        'Handle traffic spikes from 100 to 10 million requests without configuration or slowdown.',
    },
    {
      icon: Zap,
      title: 'Intelligent Caching',
      description:
        'Smart cache invalidation, instant purging, and optimal cache rules without configuration.',
    },
    {
      icon: Shield,
      title: 'Security & Privacy',
      description:
        'DDoS protection, hotlink prevention, signed URLs, GDPR compliance, and data residency controls.',
    },
  ];
</script>

<section
  id="core-features"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 rounded-full mb-3">
          <Layers size={14} class="text-emerald-500" />
          <span class="text-xs font-medium text-emerald-500 uppercase tracking-wider"
            >Enterprise Grade CDN</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Built for <span class="text-emerald-500">reliability</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          High performance infrastructure that scales with your business
        </p>
      </div>

      <!-- Feature Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {#each features as feature, i}
          {@const Icon = feature.icon}
          <div
            class="feature-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg opacity-0"
            use:scrollReveal={{ duration: 600, delay: i * 100 }}
          >
            <div class="card-body p-6">
              <div class="flex items-start gap-4">
                <div class="p-3 rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Icon size={24} />
                </div>
                <div class="flex-1">
                  <h3 class="font-bold text-base mb-2">{feature.title}</h3>
                  <p class="text-sm text-base-content/60 leading-relaxed">{feature.description}</p>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</section>

<style>
  .card {
    position: relative;
    overflow: hidden;
    border-radius: 1rem;
    corner-shape: squircle(1rem);
    box-shadow:
      0 8px 20px -6px rgb(0 0 0 / 0.12),
      0 2px 6px -2px rgb(0 0 0 / 0.08),
      inset 0 1px 2px 0 rgb(255 255 255 / 0.04),
      inset 0 -1px 3px 0 rgb(0 0 0 / 0.02);
  }

  .card::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgb(255 255 255 / 0.1) 0%,
      rgb(255 255 255 / 0.03) 40%,
      transparent 60%
    );
    opacity: 0.3;
    border-radius: inherit;
    pointer-events: none;
  }
</style>
