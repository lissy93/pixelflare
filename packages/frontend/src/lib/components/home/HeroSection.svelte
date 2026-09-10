<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { ArrowRight, BookOpen, Check } from '@lucide/svelte';
  import { SITE, LINKS } from '@pixflare/config';
  import HeroDiagram, { type SeatKind } from '$lib/components/home/HeroDiagram.svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';
  import { authStore } from '$lib/stores/auth.svelte';
  import { t, m } from '$lib/utils/language';

  const WORD_INTERVAL_MS = { speed: 7200, target: 3600 };

  const speedWords = [
    t(m.home_hero_dynamic_word_open),
    t(m.home_hero_dynamic_word_fast),
    t(m.home_hero_dynamic_word_free),
    t(m.home_hero_dynamic_word_safe),
    t(m.home_hero_dynamic_word_easy),
  ];

  // Each target word is a document the image can be embedded into
  const targets: { word: string; kind: SeatKind }[] = [
    { word: t(m.home_hero_target_word_websites), kind: 'website' },
    { word: t(m.home_hero_target_word_readme_files), kind: 'readme' },
    { word: t(m.home_hero_target_word_blog_posts), kind: 'blog' },
    { word: t(m.home_hero_target_word_emails), kind: 'email' },
  ];

  const inTheBox = [
    t(m.home_hero_badge_free_forever),
    t(m.home_hero_badge_no_credit_card),
    t(m.home_hero_badge_open_source),
  ];

  let speedIndex = $state(0);
  let targetIndex = $state(0);
  let shouldAnimate = $state(false);

  const speedWord = $derived(speedWords[speedIndex]);
  const target = $derived(targets[targetIndex]);

  // Send known-logged-out visitors straight to login instead of bouncing via /app
  function handleCtaClick(event: MouseEvent) {
    if (!authStore.isChecking && !authStore.isAuthenticated) {
      event.preventDefault();
      goto('/login');
    }
  }

  onMount(() => {
    shouldAnimate =
      !accessibilityStore.settings.reduceMotion &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!shouldAnimate) return;

    const speedTimer = setInterval(() => {
      speedIndex = (speedIndex + 1) % speedWords.length;
    }, WORD_INTERVAL_MS.speed);
    const targetTimer = setInterval(() => {
      targetIndex = (targetIndex + 1) % targets.length;
    }, WORD_INTERVAL_MS.target);

    return () => {
      clearInterval(speedTimer);
      clearInterval(targetTimer);
    };
  });
</script>

<section id="hero" class="hero pf-studs">
  <div class="pf-container">
    <div class="topbar">
      <a href="/" class="brand">
        <img src="/icons/icon-192x192.png" alt="" width="40" height="40" />
        <span>{SITE.title}</span>
      </a>
      <div class="topbar-actions">
        <a
          href="/docs"
          class="pf-btn pf-btn--icon"
          aria-label={t(m.home_hero_docs_aria)}
          use:tooltip={{ text: t(m.home_hero_docs_tooltip), delay: 300, position: 'bottom' }}
        >
          <BookOpen size={20} />
        </a>
        <a
          href={LINKS.github}
          target="_blank"
          rel="noopener noreferrer"
          class="pf-btn pf-btn--icon"
          aria-label={t(m.home_hero_github_aria)}
          use:tooltip={{ text: t(m.home_hero_github_tooltip), delay: 300, position: 'bottom' }}
        >
          <GithubIcon size={20} />
        </a>
      </div>
    </div>

    <div class="cover">
      <div class="copy">
        <h1 class="headline">
          {t(m.home_hero_title_prefix)}
          <span class="word word--piece">
            {#key speedWord}
              <span class="word-inner" class:animate={shouldAnimate}>{speedWord}</span>
            {/key}
            <span class="word-ghost" aria-hidden="true">{speedWords[0]}</span>
          </span>
          {t(m.home_hero_title_middle)}
          <span class="word word--seat">
            {#key target.word}
              <span class="word-inner" class:animate={shouldAnimate}>{target.word}</span>
            {/key}
            <span class="word-ghost" aria-hidden="true">{targets[1].word}</span>
          </span>
        </h1>

        <p class="lede">
          <strong>{t(m.home_hero_subtitle_line1)}</strong><br />
          {t(m.home_hero_subtitle_line2)}
        </p>

        <div class="actions">
          <a href="/app" onclick={handleCtaClick} class="pf-btn pf-btn--primary pf-btn--lg">
            {authStore.isAuthenticated
              ? t(m.home_hero_cta_authenticated)
              : t(m.home_hero_cta_default)}
            <ArrowRight size={20} />
          </a>
          <a
            href={LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            class="pf-btn pf-btn--lg"
          >
            <GithubIcon size={18} />
            {t(m.home_deployment_cta_button)}
          </a>
        </div>

        <ul class="in-the-box" aria-label={t(m.home_hero_in_the_box)}>
          {#each inTheBox as item (item)}
            <li>
              <span class="pf-tick"><Check size={14} strokeWidth={3} /></span>
              {item}
            </li>
          {/each}
        </ul>
      </div>

      <div class="figure">
        <HeroDiagram kind={target.kind} animate={shouldAnimate} />
      </div>
    </div>
  </div>
</section>

<style>
  .hero {
    padding-top: 1.25rem;
    padding-bottom: clamp(3rem, 6vw, 5rem);
    overflow: hidden;
  }

  .topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: clamp(2.5rem, 6vw, 5rem);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    font-weight: 800;
    font-size: 1.15rem;
    letter-spacing: -0.02em;
    color: var(--pf-ink);
    text-decoration: none;
  }

  .brand img {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 10px;
    border: var(--pf-line) solid var(--pf-ink);
    image-rendering: pixelated;
  }

  .topbar-actions {
    display: flex;
    gap: 0.5rem;
  }

  .cover {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    gap: clamp(2rem, 5vw, 5rem);
    align-items: center;
  }

  .headline {
    font-size: clamp(2.4rem, 4.6vw, 4.2rem);
    font-weight: 800;
    line-height: 1.04;
    letter-spacing: -0.035em;
    text-wrap: pretty;
    color: var(--pf-ink);
    margin: 0;
  }

  .word {
    position: relative;
    display: inline-block;
    white-space: nowrap;
  }

  .word-ghost {
    visibility: hidden;
  }

  .word-inner {
    position: absolute;
    inset-inline-start: 0;
    top: 0;
  }

  .word-inner.animate {
    animation: word-in 520ms cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .word--piece {
    color: var(--pf-red);
  }

  .word--seat .word-inner {
    text-decoration: underline;
    text-decoration-style: dashed;
    text-decoration-thickness: 0.06em;
    text-underline-offset: 0.14em;
    text-decoration-color: var(--pf-blue);
  }

  @keyframes word-in {
    from {
      opacity: 0;
      transform: translateY(0.35em);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .lede {
    margin-top: 1.5rem;
    max-width: 36rem;
    font-size: clamp(1.05rem, 1.4vw, 1.2rem);
    line-height: 1.55;
    color: var(--pf-ink-soft);
    text-wrap: pretty;
  }

  .lede strong {
    color: var(--pf-ink);
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    margin-top: 2rem;
  }

  .in-the-box {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.4rem;
    margin: 1.75rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--pf-ink);
  }

  .in-the-box li {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
  }

  .figure {
    min-width: 0;
  }

  @media (max-width: 1023px) {
    .cover {
      grid-template-columns: 1fr;
      gap: 3rem;
    }
    .figure {
      order: 2;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .word-inner.animate {
      animation: none;
    }
  }
</style>
