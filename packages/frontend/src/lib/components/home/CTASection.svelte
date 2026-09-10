<script lang="ts">
  import { ArrowRight, Check, BookOpen, Code2 } from '@lucide/svelte';
  import { LINKS } from '@pixflare/config';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import GithubIcon from '$lib/components/ui/GithubIcon.svelte';
  import { demoImage } from '$lib/constants/homeAssets';
  import { t, m } from '$lib/utils/language';

  const badges = [
    t(m.home_cta_badge_no_credit_card),
    t(m.home_cta_badge_open_source),
    t(m.home_cta_badge_free_forever),
  ];

  const stats = [
    { value: t(m.home_cta_stat_images_served), label: t(m.home_cta_stat_images_served_label) },
    { value: t(m.home_cta_stat_uptime), label: t(m.home_cta_stat_uptime_label) },
    { value: t(m.home_cta_stat_response_time), label: t(m.home_cta_stat_response_time_label) },
  ];

  const links = [
    { icon: GithubIcon, label: t(m.footer_github), href: LINKS.github, external: true },
    { icon: BookOpen, label: t(m.footer_documentation), href: '/docs', external: false },
    { icon: Code2, label: t(m.footer_api_spec), href: LINKS.api_spec, external: true },
  ];
</script>

<section id="cta" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="09" tab={t(m.section_nav_get_started)} subtitle={t(m.home_cta_subtitle)}>
      {#snippet title()}
        {t(m.home_cta_title)} <span class="pf-hl">{t(m.home_cta_title_images)}</span>?
      {/snippet}
    </StepHead>

    <div class="spread">
      <div class="pf-sheet done">
        <span class="pf-sheet-tab pf-sheet-tab--yellow">
          <Check size={12} strokeWidth={3} />
          {t(m.home_deployment_workflow_live_label)}
        </span>
        <img
          src={demoImage('w512')}
          alt={t(m.home_hero_piece_alt)}
          width="512"
          height="512"
          loading="lazy"
        />
        <ul class="badges">
          {#each badges as badge (badge)}
            <li>
              <span class="pf-tick"><Check size={13} strokeWidth={3} /></span>
              {badge}
            </li>
          {/each}
        </ul>
      </div>

      <div class="side">
        <a href="/app" class="pf-btn pf-btn--primary pf-btn--lg go">
          {t(m.home_cta_button_start_free)}
          <ArrowRight size={20} />
        </a>

        <dl class="pf-sheet spec">
          {#each stats as stat (stat.label)}
            <div class="spec-row">
              <dt>{stat.value}</dt>
              <dd>{stat.label}</dd>
            </div>
          {/each}
        </dl>

        <div class="links">
          {#each links as link (link.href)}
            {@const Icon = link.icon}
            <a
              href={link.href}
              class="pf-btn pf-btn--sm"
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
            >
              <Icon size={16} />
              {link.label}
            </a>
          {/each}
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .spread {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: 1.5rem;
    align-items: start;
  }

  .done {
    padding: 2.5rem 1.5rem 1.5rem;
    display: grid;
    gap: 1.25rem;
    justify-items: center;
  }

  .done img {
    width: min(100%, 16rem);
    height: auto;
    border-radius: 10px;
  }

  .badges {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem 1.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.9rem;
    font-weight: 600;
  }

  .badges li {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }

  .side {
    display: grid;
    gap: 1.25rem;
  }

  .go {
    width: 100%;
    font-size: 1.15rem;
    min-height: 4rem;
  }

  .spec {
    display: grid;
    margin: 0;
    padding: 0.35rem 1.25rem;
  }

  .spec-row {
    display: flex;
    align-items: baseline;
    gap: 0.75rem;
    padding: 0.7rem 0;
  }

  .spec-row + .spec-row {
    border-top: var(--pf-line) solid var(--pf-paper-line);
  }

  dt {
    font-weight: 900;
    font-size: 1.35rem;
    letter-spacing: -0.03em;
    line-height: 1;
    min-width: 5.5rem;
    font-variant-numeric: tabular-nums;
  }

  dd {
    margin: 0;
    font-size: 0.9rem;
    color: var(--pf-paper-muted);
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  @media (max-width: 800px) {
    .spread {
      grid-template-columns: 1fr;
    }
  }
</style>
