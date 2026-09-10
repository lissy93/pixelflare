<script lang="ts">
  import { BarChart3, Users, Zap, Image, Sparkles } from '@lucide/svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import { SCREENSHOTS } from '$lib/constants/homeAssets';
  import { t, m } from '$lib/utils/language';

  const insights = [
    { icon: Users, text: t(m.home_stats_audience_insight_text) },
    { icon: BarChart3, text: t(m.home_stats_monitor_bandwidth_text) },
    { icon: Zap, text: t(m.home_stats_speed_insights_text) },
    { icon: Image, text: t(m.home_stats_top_images_text) },
    { icon: Sparkles, text: t(m.home_stats_ai_optimization_text) },
  ];
</script>

<section id="stats" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="03" tab={t(m.home_stats_badge)} subtitle={t(m.home_stats_subtitle)}>
      {#snippet title()}
        {t(m.home_stats_title_prefix)}
        <span class="pf-hl">{t(m.home_stats_title_highlight)}</span>
      {/snippet}
    </StepHead>

    <div class="spread">
      <div class="pf-sheet shot">
        <span class="pf-sheet-tab pf-sheet-tab--red">{t(m.home_stats_live_dashboard)}</span>
        <img
          src={SCREENSHOTS.statsPage.src}
          alt={t(m.home_stats_screenshot_alt)}
          loading="lazy"
          width={SCREENSHOTS.statsPage.width}
          height={SCREENSHOTS.statsPage.height}
        />
      </div>

      <div class="pf-sheet list">
        <span class="pf-sheet-tab">{t(m.home_stats_key_insights)}</span>
        <ul>
          {#each insights as insight (insight.text)}
            {@const Icon = insight.icon}
            <li>
              <span class="pf-icon pf-icon--yellow"><Icon size={18} strokeWidth={2.25} /></span>
              <p>{insight.text}</p>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </div>
</section>

<style>
  .spread {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: 1.5rem;
    align-items: start;
  }

  .shot {
    overflow: hidden;
    padding: 0;
  }

  .shot img {
    display: block;
    width: 100%;
    height: auto;
    margin-top: 2rem;
    border-top: var(--pf-line) solid var(--pf-ink);
  }

  .list {
    padding: 2.5rem 1.25rem 1.25rem;
  }

  ul {
    display: grid;
    gap: 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 0.85rem;
    align-items: flex-start;
  }

  li p {
    margin: 0;
    padding-top: 0.45rem;
    font-size: 0.95rem;
    line-height: 1.5;
  }

  @media (max-width: 900px) {
    .spread {
      grid-template-columns: 1fr;
    }
  }
</style>
