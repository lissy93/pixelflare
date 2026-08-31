<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { Globe, ShieldCheck, Sparkles, TrendingUp, Zap, Shield, Layers } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import '$lib/styles/card-base.css';

  const features = [
    {
      icon: Globe,
      title: t(m.home_core_features_global_performance_title),
      description: t(m.home_core_features_global_performance_description),
    },
    {
      icon: ShieldCheck,
      title: t(m.home_core_features_reliability_title),
      description: t(m.home_core_features_reliability_description),
    },
    {
      icon: Sparkles,
      title: t(m.home_core_features_lossless_quality_title),
      description: t(m.home_core_features_lossless_quality_description),
    },
    {
      icon: TrendingUp,
      title: t(m.home_core_features_infinite_scalability_title),
      description: t(m.home_core_features_infinite_scalability_description),
    },
    {
      icon: Zap,
      title: t(m.home_core_features_intelligent_caching_title),
      description: t(m.home_core_features_intelligent_caching_description),
    },
    {
      icon: Shield,
      title: t(m.home_core_features_security_privacy_title),
      description: t(m.home_core_features_security_privacy_description),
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
            >{t(m.home_core_features_badge)}</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          {t(m.home_core_features_title_prefix)}
          <span class="text-emerald-500">{t(m.home_core_features_title_highlight)}</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          {t(m.home_core_features_subtitle)}
        </p>
      </div>

      <!-- Feature Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {#each features as feature, i}
          {@const Icon = feature.icon}
          <div
            class="feature-card card-base bg-base-100/80 backdrop-blur border border-base-300/50 opacity-0"
            use:scrollReveal={{ duration: 600, delay: i * 50 }}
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
  /* Component-specific styles only */
</style>
