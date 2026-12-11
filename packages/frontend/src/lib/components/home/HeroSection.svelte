<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { BookOpen, ArrowRight } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { parallax } from '$lib/actions/parallax';
  import { tooltip } from '$lib/actions/tooltip';
  import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { t, m } from '$lib/utils/language';

  // Rotating words for dynamic text
  const speedWords = [
    t(m.home_hero_dynamic_word_open),
    t(m.home_hero_dynamic_word_fast),
    t(m.home_hero_dynamic_word_free),
    t(m.home_hero_dynamic_word_safe),
    t(m.home_hero_dynamic_word_easy),
  ];
  const targetWords = [
    t(m.home_hero_target_word_websites),
    t(m.home_hero_target_word_readme_files),
    t(m.home_hero_target_word_blog_posts),
    t(m.home_hero_target_word_emails),
  ];

  let currentSpeedIndex = $state(0);
  let currentTargetIndex = $state(0);
  let isMounted = $state(false);
  let shouldAnimate = $state(false);

  /**
   * CTA click handler
   * If auth is known and user is not authenticated, go directly to /login
   * Otherwise, go to /app (which handles auth redirects if needed)
   */
  function handleCtaClick(event: MouseEvent) {
    if (!authStore.isChecking && !authStore.isAuthenticated) {
      event.preventDefault();
      goto('/login');
    }
  }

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

<section id="hero" class="relative min-h-screen flex items-center justify-center overflow-hidden">
  <!-- Animated gradient background -->
  <div
    class="absolute inset-0 bg-linear-to-br from-primary/10 via-accent/5 to-base-100 -z-10"
    use:parallax={{ intensity: 0.1, direction: 'down' }}
  >
    <!-- Decorative gradient orbs -->
    <div
      class="absolute top-20 right-20 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.15, direction: 'down' }}
    ></div>
    <div
      class="absolute bottom-20 left-20 w-96 h-96 bg-accent/20 rounded-full blur-3xl"
      use:parallax={{ intensity: 0.12, direction: 'up' }}
    ></div>
  </div>

  <!-- Icon buttons in top-right -->
  <div class="absolute top-8 right-8 flex gap-2 z-20">
    <a
      href="/docs"
      class="btn btn-circle btn-ghost hover:bg-base-200"
      aria-label={t(m.home_hero_docs_aria)}
      use:tooltip={{
        text: t(m.home_hero_docs_tooltip),
        delay: 300,
        position: 'left',
      }}
    >
      <BookOpen size={20} />
    </a>
    <a
      href="https://github.com/lissy93/pixelflare"
      target="_blank"
      rel="noopener noreferrer"
      class="btn btn-circle btn-ghost hover:bg-base-200"
      aria-label={t(m.home_hero_github_aria)}
      use:tooltip={{ text: t(m.home_hero_github_tooltip), delay: 300, position: 'left' }}
    >
      <GithubIcon size={20} />
    </a>
  </div>

  <!-- Hero content -->
  <div class="container mx-auto px-4 py-20 text-center max-w-5xl relative z-10">
    <!-- Main headline with animated words -->
    <h1 class="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
      {t(m.home_hero_title_prefix)}
      {#if isMounted && shouldAnimate}
        <span class="relative inline-block align-baseline">
          <!-- Invisible placeholder to reserve space -->
          <span class="invisible">{speedWords[0]}</span>
          <!-- Animated words positioned absolutely on top -->
          {#each speedWords as word, i (i)}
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
      {t(m.home_hero_title_middle)}
      {#if isMounted && shouldAnimate}
        <span class="relative inline-block align-baseline">
          <!-- Invisible placeholder to reserve space -->
          <span class="invisible">{targetWords[0]}</span>
          <!-- Animated words positioned absolutely on top -->
          {#each targetWords as word, i (i)}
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
      {t(m.home_hero_subtitle_line1)}<br />
      {t(m.home_hero_subtitle_line2)}
    </p>

    <!-- CTA -->
    <div class="flex justify-center">
      <a
        href="/app"
        onclick={handleCtaClick}
        class="cta-button btn btn-primary btn-lg text-lg px-8 shadow-lg hover:shadow-xl transition-all hover:scale-101 group relative overflow-hidden"
      >
        <span class="relative z-10">
          {authStore.isAuthenticated
            ? t(m.home_hero_cta_authenticated)
            : t(m.home_hero_cta_default)}
        </span>
        <ArrowRight
          class="ml-2 group-hover:translate-x-1 transition-transform relative z-10"
          size={20}
        />
      </a>
    </div>

    <!-- Trust signals -->
    <div class="mt-12 flex flex-wrap justify-center gap-6 text-sm text-base-content/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>{t(m.home_hero_badge_free_forever)}</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>{t(m.home_hero_badge_no_credit_card)}</span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-success"></div>
        <span>{t(m.home_hero_badge_open_source)}</span>
      </div>
    </div>
  </div>
</section>

<style>
  /* CTA Button Glass Effect & Shimmer */
  .cta-button::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.2) 0%,
      transparent 50%,
      rgba(0, 0, 0, 0.25) 100%
    );
    pointer-events: none;
  }

  .cta-button::after {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 300%;
    height: 300%;
    background: linear-gradient(
      135deg,
      transparent 0%,
      transparent 40%,
      rgba(255, 255, 255, 0.2) 50%,
      transparent 60%,
      transparent 100%
    );
    animation: shimmer 5s ease-in-out infinite;
    animation-delay: 2s;
    pointer-events: none;
  }

  @keyframes shimmer {
    0%,
    100% {
      transform: translate(-50%, -50%);
      opacity: 0;
    }
    10% {
      opacity: 1;
    }
    15%,
    95% {
      opacity: 0;
    }
  }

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
    .cta-button::after {
      animation: none;
    }
  }
</style>
