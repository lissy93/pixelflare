<script lang="ts">
  import { Globe, ShieldCheck, Sparkles, TrendingUp, Zap, Shield } from '@lucide/svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import { t, m } from '$lib/utils/language';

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

<section id="core-features" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead
      num="01"
      tab={t(m.home_core_features_badge)}
      subtitle={t(m.home_core_features_subtitle)}
    >
      {#snippet title()}
        {t(m.home_core_features_title_prefix)}
        <span class="pf-hl">{t(m.home_core_features_title_highlight)}</span>
      {/snippet}
    </StepHead>

    <div class="pf-cells parts">
      {#each features as feature (feature.title)}
        {@const Icon = feature.icon}
        <div class="pf-cell part">
          <div class="part-head">
            <span class="pf-icon pf-icon--sky"><Icon size={20} strokeWidth={2.25} /></span>
          </div>
          <h3 class="pf-cell-title">{feature.title}</h3>
          <p class="pf-cell-text">{feature.description}</p>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .parts {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .part-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  @media (max-width: 900px) {
    .parts {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 560px) {
    .parts {
      grid-template-columns: 1fr;
    }
  }
</style>
