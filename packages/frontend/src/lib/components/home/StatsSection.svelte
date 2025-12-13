<script lang="ts">
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { BarChart3, Users, Zap, Image, Sparkles, TrendingUp } from 'lucide-svelte';

  const features = [
    {
      icon: Users,
      text: 'Understand your audience with per-user unique hit counts, geographic breakdown and speeds',
    },
    {
      icon: BarChart3,
      text: 'Monitor bandwidth, storage and requests',
    },
    {
      icon: Zap,
      text: 'Get insights to help speed up your pages',
    },
    {
      icon: Image,
      text: 'Discover top images and resources',
    },
    {
      icon: Sparkles,
      text: 'AI-powered optimization tips based on real data',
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
          <span class="text-xs font-medium text-yellow-500 uppercase tracking-wider">Analytics</span
          >
        </div>
        <h2 class="text-3xl md:text-4xl font-bold mb-3">
          Real-time image <span class="text-yellow-500">insights</span>
        </h2>
        <p class="text-base text-base-content/60 max-w-xl mx-auto">
          Understand your usage without compromising user privacy
        </p>
      </div>

      <!-- Two Cards Side by Side -->
      <div
        class="grid grid-cols-1 lg:grid-cols-2 gap-4"
        use:scrollReveal={{ stagger: 100, staggerSelector: '.stats-card', duration: 600 }}
      >
        <!-- Left Card: Features List -->
        <div
          class="stats-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg"
        >
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4">Key Insights</h3>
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
        <div
          class="stats-card card bg-base-100/80 backdrop-blur border border-base-300/50 shadow-lg"
        >
          <div class="card-body p-6">
            <h3 class="font-bold text-lg mb-4">Live Dashboard</h3>
            <div class="rounded-lg overflow-hidden border border-base-300/50 bg-base-200">
              <img
                src="https://pixelflare.cc/alicia/pixelflare/stats-page.png"
                alt="Screenshot of Stats Page showing analytics dashboard"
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
  .card {
    position: relative;
    overflow: hidden;
    border-radius: 1rem;
    corner-shape: round;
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
