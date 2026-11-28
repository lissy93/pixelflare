<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { BarChart3, Users, Zap, Image, Sparkles, TrendingUp } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import '$lib/styles/card-base.css';

  const features = [
    {
      icon: Users,
      text: t(m.home_stats_audience_insight_text),
    },
    {
      icon: BarChart3,
      text: t(m.home_stats_monitor_bandwidth_text),
    },
    {
      icon: Zap,
      text: t(m.home_stats_speed_insights_text),
    },
    {
      icon: Image,
      text: t(m.home_stats_top_images_text),
    },
    {
      icon: Sparkles,
      text: t(m.home_stats_ai_optimization_text),
    },
  ];
</script>

<section
  id="stats"
  class="min-h-[calc(100vh-3rem)] py-12 md:py-20 relative overflow-hidden bg-gradient-to-b from-base-200 to-base-100"
>
  <div class="container mx-auto px-4">
    <div class="max-w-5xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-8" use:scrollReveal={{ duration: 600 }}>
        <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-yellow-500/10 rounded-full mb-3">
          <TrendingUp size={14} class="text-yellow-500" />
          <span class="text-xs font-medium text-yellow-500 uppercase tracking-wider">
            {t(m.home_stats_badge)}
          </span>
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          {t(m.home_stats_title_prefix)}
          <span class="text-yellow-500">{t(m.home_stats_title_highlight)}</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          {t(m.home_stats_subtitle)}
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.stats-card', duration: 600 }}
      >
        <!-- Left Card: Features List -->
        <div class="stats-card card-base bg-base-100/80 backdrop-blur border border-base-300/50">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4">{t(m.home_stats_key_insights)}</h3>
            <div class="flex flex-col gap-4">
              {#each features as feature}
                {@const Icon = feature.icon}
                <div class="flex items-center gap-3">
                  <div class="p-2 rounded-lg bg-yellow-500/10 text-yellow-500 mt-0.5">
                    <Icon size={18} />
                  </div>
                  <p class="text-sm text-base-content/70 leading-relaxed flex-1">{feature.text}</p>
                </div>
              {/each}
            </div>
          </div>
        </div>

        <!-- Right Card: Screenshot -->
        <div class="stats-card card-base bg-base-100/80 backdrop-blur border border-base-300/50">
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4">{t(m.home_stats_live_dashboard)}</h3>
            <div class="rounded-lg overflow-hidden border border-base-300/50 bg-base-200">
              <img
                src="https://pixelflare.cc/alicia/pixelflare/stats-page.png"
                alt={t(m.home_stats_screenshot_alt)}
                class="w-full h-auto"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  /* Component-specific styles only */
</style>
