<script lang="ts">
  import { onMount } from 'svelte';
  import { Github, BookOpen, ArrowRight } from 'lucide-svelte';
  import { parallax } from '$lib/actions/parallax';
  import { accessibilityStore } from '$lib/stores/accessibility.svelte';

  // Rotating words for dynamic text
  const speedWords = ['fast', 'free', 'easy', 'open', 'safe'];
  const targetWords = ['websites', 'README files', 'blog posts', 'emails'];

  let currentSpeedIndex = $state(0);
  let currentTargetIndex = $state(0);
  let isMounted = $state(false);
  let shouldAnimate = $state(false);

  onMount(() => {
    isMounted = true;

    // Check if animations should be enabled (only on client-side)
    shouldAnimate =
      !accessibilityStore.settings.reduceMotion &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!shouldAnimate) return;

    // Rotate speed words every 2.5s
    const speedInterval = setInterval(() => {
      currentSpeedIndex = (currentSpeedIndex + 1) % speedWords.length;
    }, 5000);

    // Rotate target words every 3s (offset for visual variety)
    const targetInterval = setInterval(() => {
      currentTargetIndex = (currentTargetIndex + 1) % targetWords.length;
    }, 3000);

    return () => {
      clearInterval(speedInterval);
      clearInterval(targetInterval);
    };
  });
</script>

<section class="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
  <!-- Animated gradient background -->
  <div
    class="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-base-100 -z-10"
    use:parallax={{ intensity: 0.1, direction: 'down' }}
  >
    <!-- Decorative gradient orbs -->
    <div
      class="absolute top-20 right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.15, direction: 'up' }}
    ></div>
    <div
      class="absolute bottom-20 left-20 w-96 h-96 bg-accent/20 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.12, direction: 'down' }}
    ></div>
  </div>

  <!-- Hero content -->
  <div class="container mx-auto px-4 py-20 text-center max-w-5xl relative z-10">
    <!-- Main headline with animated words -->
    <h1 class="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
      The
      {#if isMounted && shouldAnimate}
        <span class="relative inline-block align-baseline">
          <!-- Invisible placeholder to reserve space -->
          <span class="invisible">open</span>
          <!-- Animated words positioned absolutely on top -->
          {#each speedWords as word, i}
            {#if i === currentSpeedIndex}
              <span
                class="absolute top-0 left-0 text-primary animate-word-slide-in"
                style="animation-duration: 800ms;"
              >
                {word}
              </span>
            {/if}
          {/each}
        </span>
      {:else}
        <span class="text-primary">{speedWords[0]}</span>
      {/if}
      image CDN for embedding images into your
      {#if isMounted && shouldAnimate}
        <span class="relative inline-block align-baseline">
          <!-- Invisible placeholder to reserve space -->
          <span class="invisible">website</span>
          <!-- Animated words positioned absolutely on top -->
          {#each targetWords as word, i}
            {#if i === currentTargetIndex}
              <span
                class="absolute top-0 left-0 text-accent animate-word-slide-in"
                style="animation-duration: 800ms;"
              >
                {word}
              </span>
            {/if}
          {/each}
        </span>
      {:else}
        <span class="text-accent">{targetWords[0]}</span>
      {/if}
    </h1>

    <!-- Subtext -->
    <p class="text-lg sm:text-xl md:text-2xl text-base-content/70 mb-12 max-w-3xl mx-auto">
      The never-expiring, high-res image hosting solution.<br />
      On-the-fly resizing, custom domains, real-time stats, AI search, automated S3-sync, API-enabled,
      and so much more.
    </p>

    <!-- CTAs -->
    <div class="flex flex-col sm:flex-row gap-4 justify-center items-center">
      <!-- Primary CTA -->
      <a
        href="/dashboard"
        class="btn btn-primary btn-lg text-lg px-8 shadow-lg hover:shadow-xl transition-all hover:scale-105 group"
      >
        Get Started
        <ArrowRight class="ml-2 group-hover:translate-x-1 transition-transform" size={20} />
      </a>

      <!-- Secondary CTAs -->
      <div class="flex gap-3">
        <a
          href="https://github.com/yourusername/pixflare"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-outline btn-lg gap-2 hover:scale-105 transition-transform"
        >
          <Github size={20} />
          <span class="hidden sm:inline">GitHub</span>
        </a>
        <a href="/docs" class="btn btn-outline btn-lg gap-2 hover:scale-105 transition-transform">
          <BookOpen size={20} />
          <span class="hidden sm:inline">Docs</span>
        </a>
      </div>
    </div>

    <!-- Trust signals -->
    <div class="mt-12 flex flex-wrap justify-center gap-6 text-sm text-base-content/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>Free tier forever</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>No credit card required</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>Open source</span>
      </div>
    </div>
  </div>
</section>

<style>
  @keyframes word-slide-in {
    0% {
      opacity: 0;
      transform: translateY(20px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .animate-word-slide-in {
    animation: word-slide-in ease-out forwards;
    white-space: nowrap;
  }

  /* Ensure proper baseline alignment for rotating words container */
  h1 .relative.inline-block {
    vertical-align: baseline;
    line-height: inherit;
  }

  /* Invisible placeholder maintains space while absolutely positioned words animate */
  h1 .invisible {
    visibility: hidden;
    white-space: nowrap;
  }

  /* Absolutely positioned animated words */
  h1 .absolute {
    white-space: nowrap;
    width: max-content;
  }

  /* Responsive font sizing with fluid typography */
  h1 {
    line-height: 1.1;
  }

  @media (prefers-reduced-motion: reduce) {
    .animate-word-slide-in {
      animation: none;
      opacity: 1;
      transform: none;
    }
  }
</style>
