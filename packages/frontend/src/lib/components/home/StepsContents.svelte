<script lang="ts">
  import { t, m } from '$lib/utils/language';

  const steps = [
    { id: 'core-features', label: t(m.section_nav_core_features) },
    { id: 'web-ui', label: t(m.section_nav_web_ui) },
    { id: 'stats', label: t(m.section_nav_analytics) },
    { id: 'data-ownership', label: t(m.section_nav_data_ownership) },
    { id: 'api', label: t(m.section_nav_api) },
    { id: 'deployment', label: t(m.section_nav_deployment) },
    { id: 'cloudflare-section', label: t(m.section_nav_cloudflare) },
    { id: 'pricing', label: t(m.section_nav_pricing) },
    { id: 'cta', label: t(m.section_nav_get_started) },
  ];
</script>

<nav class="contents-strip" aria-label={t(m.home_steps_nav_label)}>
  <div class="pf-container">
    <ol class="strip">
      {#each steps as step, i (step.id)}
        <li>
          <a href="#{step.id}">
            <span class="num">{String(i + 1).padStart(2, '0')}</span>
            <span class="label">{step.label}</span>
          </a>
        </li>
      {/each}
    </ol>
  </div>
</nav>

<style>
  .contents-strip {
    border-top: var(--pf-line) solid var(--pf-ink);
    border-bottom: var(--pf-line) solid var(--pf-ink);
    background: var(--pf-paper);
    color: var(--pf-paper-ink);
  }

  .strip {
    display: flex;
    gap: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .strip::-webkit-scrollbar {
    display: none;
  }

  li {
    flex: 1 1 auto;
  }

  li + li a {
    border-inline-start: var(--pf-line) solid var(--pf-paper-line);
  }

  a {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
    padding: 0.8rem 0.75rem;
    text-decoration: none;
    color: inherit;
    white-space: nowrap;
    transition: background-color 140ms ease;
  }

  a:hover {
    background: color-mix(in srgb, var(--pf-sky) 30%, var(--pf-paper));
  }

  a:focus-visible {
    outline: 3px solid var(--pf-yellow);
    outline-offset: -3px;
  }

  .num {
    font-weight: 900;
    font-size: 1.1rem;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
  }

  .label {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--pf-paper-muted);
  }

  @media (max-width: 640px) {
    .strip {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--pf-line);
      background: var(--pf-paper-line);
      overflow: visible;
    }
    li + li a {
      border-inline-start: 0;
    }
    li:last-child {
      grid-column: 1 / -1;
    }
    a {
      background: var(--pf-paper);
      padding: 0.7rem 0.75rem;
      white-space: normal;
      height: 100%;
    }
    .label {
      min-width: 0;
      overflow-wrap: anywhere;
    }
  }
</style>
