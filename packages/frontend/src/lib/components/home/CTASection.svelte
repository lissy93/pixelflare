<script lang="ts">
  import { ArrowRight, Check } from 'lucide-svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { parallax } from '$lib/actions/parallax';
  import { t, m } from '$lib/utils/language';
</script>

<section
  id="cta"
  class="min-h-[calc(100vh-3rem)] py-20 md:py-32 bg-base-100 relative overflow-hidden"
>
  <!-- Animated gradient background -->
  <div
    class="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20"
    use:parallax={{ intensity: 0.1, direction: 'down' }}
  >
    <!-- Decorative elements -->
    <div
      class="absolute top-1/4 right-10 w-72 h-72 bg-primary/30 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.15, direction: 'up' }}
    ></div>
    <div
      class="absolute bottom-1/4 left-10 w-72 h-72 bg-accent/30 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.12, direction: 'down' }}
    ></div>
  </div>

  <div class="container mx-auto px-4 relative z-10">
    <div class="max-w-4xl mx-auto text-center" use:scrollReveal={{ duration: 600 }}>
      <!-- Heading -->
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
        {t(m.home_cta_title)} <span class="text-primary">{t(m.home_cta_title_images)}</span>?
      </h2>

      <!-- Subtext -->
      <p class="text-lg md:text-xl text-base-content/70 mb-8 max-w-2xl mx-auto">
        {t(m.home_cta_subtitle)}
      </p>

      <!-- Trust signals -->
      <div class="flex flex-wrap justify-center gap-6 mb-10 text-sm md:text-base">
        <div class="flex items-center gap-2 text-base-content/80">
          <div
            class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0"
          >
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_no_credit_card)}</span>
        </div>
        <div class="flex items-center gap-2 text-base-content/80">
          <div
            class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0"
          >
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_open_source)}</span>
        </div>
        <div class="flex items-center gap-2 text-base-content/80">
          <div
            class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0"
          >
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_free_forever)}</span>
        </div>
      </div>

      <!-- Primary CTA -->
      <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
        <a
          href="/app"
          class="btn btn-primary btn-lg text-lg px-10 shadow-2xl hover:shadow-primary/50 transition-all hover:scale-105 group"
        >
          {t(m.home_cta_button_start_free)}
          <ArrowRight class="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
        </a>
        <a
          href="/docs/getting-started"
          class="btn btn-outline btn-lg text-lg px-10 hover:scale-105 transition-transform"
        >
          {t(m.home_cta_button_view_docs)}
        </a>
      </div>

      <!-- Stats -->
      <div
        class="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8"
        use:scrollReveal={{ stagger: 150, staggerSelector: '.stat-item', delay: 300 }}
      >
        <div class="stat-item">
          <div class="text-3xl md:text-4xl font-bold text-primary mb-2">
            {t(m.home_cta_stat_images_served)}
          </div>
          <div class="text-sm md:text-base text-base-content/70">
            {t(m.home_cta_stat_images_served_label)}
          </div>
        </div>
        <div class="stat-item">
          <div class="text-3xl md:text-4xl font-bold text-primary mb-2">
            {t(m.home_cta_stat_uptime)}
          </div>
          <div class="text-sm md:text-base text-base-content/70">
            {t(m.home_cta_stat_uptime_label)}
          </div>
        </div>
        <div class="stat-item">
          <div class="text-3xl md:text-4xl font-bold text-primary mb-2">
            {t(m.home_cta_stat_response_time)}
          </div>
          <div class="text-sm md:text-base text-base-content/70">
            {t(m.home_cta_stat_response_time_label)}
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .btn {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .btn {
      transition: none;
    }

    .btn:hover {
      transform: none;
    }
  }
</style>
