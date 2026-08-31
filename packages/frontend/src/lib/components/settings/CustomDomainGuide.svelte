<script lang="ts">
  import {
    Link2,
    Zap,
    Shield,
    TrendingUp,
    Wifi,
    Lock,
    Check,
    Info,
    GlobeLock,
    PackageCheck,
  } from '@lucide/svelte';
  import type { CustomDomainResource } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    customDomain: CustomDomainResource | null;
  }

  const { customDomain }: Props = $props();

  const hostname = $derived(customDomain?.hostname || 'cdn.yourdomain.com');

  const urlFormats = $derived([
    {
      title: t(m.settings_custom_domain_guide_full_path),
      examples: [
        `https://${hostname}/album-name/image.jpg`,
        `https://${hostname}/album-name/image.jpg/w1024`,
      ],
      description: t(m.settings_custom_domain_guide_full_path_desc),
    },
    {
      title: t(m.settings_custom_domain_guide_short_id),
      examples: [`https://${hostname}/abc123xyz`, `https://${hostname}/abc123xyz/w512`],
      description: t(m.settings_custom_domain_guide_short_id_desc),
    },
  ]);

  const benefits = [
    {
      icon: Shield,
      title: t(m.settings_custom_domain_guide_benefit_brand),
      description: t(m.settings_custom_domain_guide_benefit_brand_desc),
    },
    {
      icon: Link2,
      title: t(m.settings_custom_domain_guide_benefit_urls),
      description: t(m.settings_custom_domain_guide_benefit_urls_desc),
    },
    {
      icon: TrendingUp,
      title: t(m.settings_custom_domain_guide_benefit_seo),
      description: t(m.settings_custom_domain_guide_benefit_seo_desc),
    },
    {
      icon: Zap,
      title: t(m.settings_custom_domain_guide_benefit_performance),
      description: t(m.settings_custom_domain_guide_benefit_performance_desc),
    },
    {
      icon: GlobeLock,
      title: t(m.settings_custom_domain_guide_benefit_origin),
      description: t(m.settings_custom_domain_guide_benefit_origin_desc),
    },
    {
      icon: PackageCheck,
      title: t(m.settings_custom_domain_guide_benefit_migration),
      description: t(m.settings_custom_domain_guide_benefit_migration_desc),
    },
  ];

  const steps = [
    {
      icon: Wifi,
      title: t(m.settings_custom_domain_guide_step_add),
      description: t(m.settings_custom_domain_guide_step_add_desc),
    },
    {
      icon: Check,
      title: t(m.settings_custom_domain_guide_step_dns),
      description: t(m.settings_custom_domain_guide_step_dns_desc),
    },
    {
      icon: Lock,
      title: t(m.settings_custom_domain_guide_step_ssl),
      description: t(m.settings_custom_domain_guide_step_ssl_desc),
    },
    {
      icon: Zap,
      title: t(m.settings_custom_domain_guide_step_start),
      description: t(m.settings_custom_domain_guide_step_start_desc),
    },
  ];
</script>

<div class="space-y-6">
  <!-- URL Formats -->
  <div>
    <h3 class="font-semibold text-sm mb-3 flex items-center gap-2">
      <Link2 class="w-4 h-4" />
      {t(m.settings_custom_domain_guide_url_formats)}
    </h3>
    <div class="space-y-4">
      {#each urlFormats as format}
        <div class="space-y-2">
          <div class="text-xs font-medium opacity-70">{format.title}</div>
          <div class="mockup-code text-xs overflow-x-auto">
            {#each format.examples as example}
              <pre data-prefix="$"><code
                  >https://<span class="text-primary">{hostname}</span>{example.replace(
                    `https://${hostname}`,
                    ''
                  )}</code
                ></pre>
            {/each}
          </div>
          <p class="text-xs opacity-60">{format.description}</p>
        </div>
      {/each}
    </div>
  </div>

  <div class="divider my-4"></div>

  <!-- Benefits -->
  <div>
    <h3 class="font-semibold text-sm mb-3 flex items-center gap-2">
      <Zap class="w-4 h-4" />
      {t(m.settings_custom_domain_guide_benefits)}
    </h3>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      {#each benefits as benefit}
        <div class="flex items-start gap-3 p-3 rounded-lg bg-base-100">
          <benefit.icon class="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <div class="text-sm font-medium mb-1">{benefit.title}</div>
            <div class="text-xs opacity-70">{benefit.description}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <div class="divider my-4"></div>

  <!-- How It Works -->
  <div>
    <h3 class="font-semibold text-sm mb-3">{t(m.settings_custom_domain_guide_how_it_works)}</h3>
    <div class="space-y-3 text-sm">
      {#each steps as step, i}
        <div class="flex gap-3">
          <div class="badge badge-primary badge-sm shrink-0 mt-0.5">{i + 1}</div>
          <step.icon class="w-4 h-4 text-primary shrink-0 mt-1" />
          <div class="flex-1">
            <div class="font-medium mb-1">{step.title}</div>
            <div class="text-xs opacity-70">{step.description}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Embed Settings Link -->
  {#if customDomain?.status === 'active'}
    <div class="alert alert-info text-sm">
      <Info class="w-5 h-5 shrink-0" />
      <span>
        {t(m.settings_custom_domain_guide_embed_settings)}
        <a href="/app/settings/embed-settings" class="link link-primary">
          {t(m.settings_custom_domain_guide_embed_settings_link)}
        </a>
      </span>
    </div>
  {/if}
</div>
