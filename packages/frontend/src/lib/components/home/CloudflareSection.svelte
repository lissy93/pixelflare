<script lang="ts">
  import type { Component } from 'svelte';
  import {
    Server,
    Database,
    HardDrive,
    Sparkles,
    Image as ImageIcon,
    FileCode,
    Workflow,
    BarChart3,
    Zap,
    Globe,
    Shield,
    Bot,
  } from '@lucide/svelte';
  import StepHead from '$lib/components/home/StepHead.svelte';
  import CloudflareIcon from '$lib/components/ui/CloudflareIcon.svelte';
  import { t, m } from '$lib/utils/language';

  interface CloudflareService {
    icon: Component;
    name: string;
    description: string;
    usage: string;
  }

  const services: CloudflareService[] = [
    {
      icon: Server,
      name: t(m.home_cloudflare_service_workers),
      description: t(m.home_cloudflare_service_workers_description),
      usage: t(m.home_cloudflare_service_workers_usage),
    },
    {
      icon: HardDrive,
      name: t(m.home_cloudflare_service_r2),
      description: t(m.home_cloudflare_service_r2_description),
      usage: t(m.home_cloudflare_service_r2_usage),
    },
    {
      icon: Database,
      name: t(m.home_cloudflare_service_d1),
      description: t(m.home_cloudflare_service_d1_description),
      usage: t(m.home_cloudflare_service_d1_usage),
    },
    {
      icon: Sparkles,
      name: t(m.home_cloudflare_service_workers_ai),
      description: t(m.home_cloudflare_service_workers_ai_description),
      usage: t(m.home_cloudflare_service_workers_ai_usage),
    },
    {
      icon: ImageIcon,
      name: t(m.home_cloudflare_service_image_resizing),
      description: t(m.home_cloudflare_service_image_resizing_description),
      usage: t(m.home_cloudflare_service_image_resizing_usage),
    },
    {
      icon: FileCode,
      name: t(m.home_cloudflare_service_pages),
      description: t(m.home_cloudflare_service_pages_description),
      usage: t(m.home_cloudflare_service_pages_usage),
    },
    {
      icon: Workflow,
      name: t(m.home_cloudflare_service_queues),
      description: t(m.home_cloudflare_service_queues_description),
      usage: t(m.home_cloudflare_service_queues_usage),
    },
    {
      icon: BarChart3,
      name: t(m.home_cloudflare_service_analytic_engine),
      description: t(m.home_cloudflare_service_analytic_engine_description),
      usage: t(m.home_cloudflare_service_analytic_engine_usage),
    },
    {
      icon: Zap,
      name: t(m.home_cloudflare_service_kv),
      description: t(m.home_cloudflare_service_kv_description),
      usage: t(m.home_cloudflare_service_kv_usage),
    },
    {
      icon: Globe,
      name: t(m.home_cloudflare_service_domains),
      description: t(m.home_cloudflare_service_domains_description),
      usage: t(m.home_cloudflare_service_domains_usage),
    },
    {
      icon: Shield,
      name: t(m.home_cloudflare_service_zero_trust),
      description: t(m.home_cloudflare_service_zero_trust_description),
      usage: t(m.home_cloudflare_service_zero_trust_usage),
    },
    {
      icon: Bot,
      name: t(m.home_cloudflare_service_turnstile),
      description: t(m.home_cloudflare_service_turnstile_description),
      usage: t(m.home_cloudflare_service_turnstile_usage),
    },
  ];

  const metrics = [
    { value: '330+', label: t(m.home_cloudflare_metric_edge_locations) },
    { value: '99.9%', label: t(m.home_cloudflare_metric_uptime_sla) },
    { value: '~50ms', label: t(m.home_cloudflare_metric_speed) },
  ];
</script>

<section id="cloudflare-section" class="pf-step pf-studs">
  <div class="pf-container">
    <StepHead num="07" tab={t(m.section_nav_cloudflare)} subtitle={t(m.home_cloudflare_subtitle)}>
      {#snippet title()}
        <span class="title-row">
          <CloudflareIcon class="cf-logo" />
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html t(m.home_cloudflare_title, {
            cloudflare: `<span class="pf-hl cf">${t(m.home_cloudflare_title_cloudflare)}</span>`,
          })}
        </span>
      {/snippet}
    </StepHead>

    <div class="pf-cells figures">
      {#each metrics as metric (metric.label)}
        <div class="pf-cell figure">
          <div class="value">{metric.value}</div>
          <div class="pf-cell-text">{metric.label}</div>
        </div>
      {/each}
    </div>

    <div class="pf-cells bricks">
      {#each services as service (service.name)}
        {@const Icon = service.icon}
        <div class="pf-cell brick">
          <div class="brick-head">
            <span class="pf-icon pf-icon--orange"><Icon size={18} strokeWidth={2.25} /></span>
            <div>
              <h3 class="pf-cell-title">{service.name}</h3>
              <div class="kind">{service.description}</div>
            </div>
          </div>
          <p class="pf-cell-text">{service.usage}</p>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .title-row {
    display: inline-flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
  }

  :global(.cf-logo) {
    width: 2.4em;
    height: auto;
    flex: none;
  }

  :global(.pf-h2 .pf-hl.cf) {
    color: var(--pf-ink);
    text-decoration-color: var(--pf-orange);
  }

  .figures {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-bottom: 1.5rem;
  }

  .figure {
    text-align: center;
  }

  .value {
    font-size: clamp(1.8rem, 3vw, 2.6rem);
    font-weight: 900;
    letter-spacing: -0.04em;
    line-height: 1;
    margin-bottom: 0.35rem;
    color: var(--pf-paper-ink);
    font-variant-numeric: tabular-nums;
  }

  .bricks {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .brick-head {
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    margin-bottom: 0.75rem;
  }

  .brick .pf-cell-title {
    margin-bottom: 0.1rem;
  }

  .kind {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--pf-paper-muted);
  }

  @media (max-width: 1000px) {
    .bricks {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 560px) {
    .figures,
    .bricks {
      grid-template-columns: 1fr;
    }
  }
</style>
