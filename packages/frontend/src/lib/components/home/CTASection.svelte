<script lang="ts">
  import { ArrowRight, Check, BookOpen, Code2 } from '@lucide/svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { scrollReveal } from '$lib/actions/scrollReveal';
  import { parallax } from '$lib/actions/parallax';
  import { t, m } from '$lib/utils/language';

  const links = [
    {
      icon: GithubIcon,
      label: 'Get source on GitHub',
      href: 'https://github.com/lissy93/pixelflare',
      external: true,
    },
    { icon: BookOpen, label: 'Documentation', href: '/docs', external: false },
    { icon: Code2, label: 'API Spec', href: 'https://pixelflare.cc/api/v1/docs', external: true },
  ];
</script>

<section
  id="cta"
  class="min-h-[calc(100vh-3rem)] py-20 md:py-32 bg-base-100 relative overflow-hidden flex items-center"
>
  <!-- Animated gradient background -->
  <div
    class="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/10 to-primary/20"
    use:parallax={{ intensity: 0.1, direction: 'down' }}
  >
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
      <h2 class="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
        {t(m.home_cta_title)} <span class="text-primary">{t(m.home_cta_title_images)}</span>?
      </h2>

      <!-- Subtext -->
      <p class="text-lg md:text-xl text-base-content/70 mb-10 max-w-2xl mx-auto">
        {t(m.home_cta_subtitle)}
      </p>

      <!-- Trust signals -->
      <div class="flex flex-wrap justify-center gap-4 md:gap-6 mb-12 text-sm md:text-base">
        <div class="flex items-center gap-2 text-base-content/80">
          <div class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_no_credit_card)}</span>
        </div>
        <div class="flex items-center gap-2 text-base-content/80">
          <div class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_open_source)}</span>
        </div>
        <div class="flex items-center gap-2 text-base-content/80">
          <div class="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
            <Check size={14} class="text-success" />
          </div>
          <span>{t(m.home_cta_badge_free_forever)}</span>
        </div>
      </div>

      <!-- Primary CTA -->
      <a
        href="/app"
        class="cta-button btn btn-primary btn-lg text-lg px-12 py-4 h-auto shadow-2xl group inline-flex items-center gap-2 relative overflow-hidden"
        aria-label={t(m.home_cta_button_start_free)}
      >
        <span class="relative z-10">{t(m.home_cta_button_start_free)}</span>
        <ArrowRight class="relative z-10" size={20} />
        <span class="shimmer"></span>
      </a>

      <!-- Secondary Links -->
      <nav class="mt-8" aria-label="Additional resources">
        <ul class="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm">
          {#each links as link}
            <li>
              <a
                href={link.href}
                class="resource-link inline-flex items-center gap-2 px-3 py-1 rounded-md bg-base-200/20 hover:bg-base-200/30 transition"
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
              >
                <span class="link-icon">
                  <svelte:component this={link.icon} size={16} />
                </span>
                <span class="link-text">{link.label}</span>
              </a>
            </li>
          {/each}
        </ul>
      </nav>

      <!-- Stats -->
      <div
        class="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-8"
        use:scrollReveal={{ stagger: 80, staggerSelector: '.stat-item', delay: 200 }}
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
  /* CTA Button with shimmer effect */
  .cta-button {
    transition: box-shadow 0.3s ease;
  }

  .cta-button:hover {
    box-shadow:
      0 0 30px oklch(var(--p) / 0.5),
      0 0 60px oklch(var(--p) / 0.3),
      0 20px 40px oklch(var(--p) / 0.2);
  }

  .shimmer {
    position: absolute;
    top: -50%;
    left: -150%;
    width: 200%;
    height: 200%;
    background: linear-gradient(
      120deg,
      transparent 0%,
      oklch(100% 0 0 / 0.2) 45%,
      oklch(100% 0 0 / 0.5) 50%,
      oklch(100% 0 0 / 0.2) 55%,
      transparent 100%
    );
    z-index: 1;
    animation: shimmer 8s ease-in-out infinite;
    pointer-events: none;
  }

  @keyframes shimmer {
    0%,
    10% {
      transform: translateX(0);
    }
    40% {
      transform: translateX(250%);
    }
    100% {
      transform: translateX(250%);
    }
  }

  /* Resource links */
  .resource-link {
    color: oklch(var(--bc) / 0.7);
    text-decoration: none;
    transition: color 0.2s ease;
    position: relative;
  }

  .link-text {
    position: relative;
  }

  .link-text::after {
    content: '';
    position: absolute;
    left: 0;
    bottom: -2px;
    width: 0;
    height: 1px;
    background-color: oklch(var(--p));
    transition: width 0.3s ease;
  }

  .resource-link:hover {
    color: oklch(var(--p));
  }

  .resource-link:hover .link-text::after {
    width: 100%;
  }

  .link-icon {
    display: inline-flex;
    transition: opacity 0.2s ease;
    opacity: 0.6;
  }

  .resource-link:hover .link-icon {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .cta-button,
    .resource-link,
    .link-icon,
    .link-text::after {
      transition: none;
    }

    .shimmer {
      animation: none;
      display: none;
    }
  }
</style>
