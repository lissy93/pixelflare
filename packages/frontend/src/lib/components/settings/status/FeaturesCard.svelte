<script lang="ts">
  import {
    Brain,
    ShieldAlert,
    Search,
    FileText,
    Lock,
    DatabaseBackup,
    XCircle,
    CheckCircle2,
    Circle,
    Activity,
    Archive,
    ShieldCheck,
  } from '@lucide/svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import type { StatusResponse } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: StatusResponse | null;
    loading?: boolean;
    error?: string | null;
  }

  const { status, loading = false, error = null }: Props = $props();

  // Map feature keys to icons and labels
  const featureConfig = {
    ai_classification: {
      icon: Brain,
      label: 'AI Image Classification',
      description: 'Automatic image tagging and categorization',
    },
    nsfw_detection: {
      icon: ShieldAlert,
      label: 'NSFW Detection',
      description: 'Content safety and moderation',
    },
    vectorize_search: {
      icon: Search,
      label: 'Semantic Search',
      description: 'AI-powered image similarity search',
    },
    realtime_analytics: {
      icon: Activity,
      label: 'Real-time Analytics',
      description: 'Live usage statistics and metrics',
    },
    batch_analytics: {
      icon: Archive,
      label: 'Batch Analytics',
      description: 'Aggregated analytics data processing',
    },
    audit_logs: {
      icon: FileText,
      label: 'Audit Logs',
      description: 'Security and compliance logging',
    },
    usage_limits: {
      icon: Lock,
      label: 'Usage Limits',
      description: 'Per-user upload quotas',
    },
    backup: {
      icon: DatabaseBackup,
      label: 'S3 Backup',
      description: 'Automated off-site backups',
    },
    cloudflare_access: {
      icon: ShieldCheck,
      label: 'Cloudflare Access',
      description: 'Enterprise authentication and access control',
    },
    turnstile_captcha: {
      icon: ShieldAlert,
      label: 'Turnstile Captcha',
      description: 'Bot protection and abuse prevention',
    },
  };
</script>

<SettingsCard
  title={t(m.settings_status_features_title)}
  description={t(m.settings_status_features_description)}
>
  {#if loading}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>{t(m.settings_status_features_error_loading)}: {error}</span>
    </div>
  {:else if status?.features}
    <div class="grid gap-3 grid-cols:1">
      {#each Object.entries(status.features) as [key, enabled]}
        {@const config = featureConfig[key as keyof typeof featureConfig]}
        {@const Icon = config?.icon}
        {#if config && Icon}
          <div class="rounded-lg border border-base-300 bg-base-100 p-4">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="rounded-full bg-base-200 p-2">
                  <Icon class="w-5 h-5" />
                </div>
                <div>
                  <p class="font-medium text-sm">{config.label}</p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                {#if enabled}
                  <CheckCircle2 class="w-5 h-5 text-success" />
                  <span class="badge badge-success badge-sm">
                    {t(m.settings_status_features_enabled)}
                  </span>
                {:else}
                  <Circle class="w-5 h-5 text-base-content/30" />
                  <span class="badge badge-ghost badge-sm">
                    {t(m.settings_status_features_disabled)}
                  </span>
                {/if}
              </div>
            </div>
            <p class="text-xs text-base-content/60 ml-11">{config.description}</p>
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="alert alert-info">
      <span>{t(m.settings_status_features_no_data)}</span>
    </div>
  {/if}
</SettingsCard>
