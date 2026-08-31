<script lang="ts">
  import {
    CheckCircle,
    XCircle,
    Clock,
    Calendar,
    Zap,
    Database,
    BarChart3,
    HardDrive,
  } from '@lucide/svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import type { DetailedStatusResponse } from '@pixflare/shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    status: DetailedStatusResponse | null;
    loading?: boolean;
    error?: string | null;
  }

  const { status, loading = false, error = null }: Props = $props();

  // Map job names to icons and display names
  const jobConfig: Record<string, { icon: typeof Clock; label: string; color: string }> = {
    cleanup: { icon: Database, label: 'Image Cleanup', color: 'text-blue-500' },
    analytics_aggregation: {
      icon: BarChart3,
      label: 'Analytics Aggregation',
      color: 'text-purple-500',
    },
    backup_sync: { icon: HardDrive, label: 'Backup Sync', color: 'text-green-500' },
  };

  // Parse cron expression to human-readable format
  function parseCronSchedule(cron: string): string {
    const parts = cron.split(' ');
    if (parts.length !== 5) return cron;

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;

    // Common patterns
    if (cron === '0 1 * * *') return 'Daily at 1:00 AM UTC';
    if (cron === '0 2 * * *') return 'Daily at 2:00 AM UTC';
    if (cron === '0 3 * * *') return 'Daily at 3:00 AM UTC';
    if (cron === '0 */6 * * *') return 'Every 6 hours';
    if (cron === '0 */4 * * *') return 'Every 4 hours';
    if (cron === '0 */2 * * *') return 'Every 2 hours';
    if (cron === '0 * * * *') return 'Every hour';
    if (cron === '*/30 * * * *') return 'Every 30 minutes';
    if (cron === '*/15 * * * *') return 'Every 15 minutes';

    // Hour patterns
    if (minute === '0' && hour.startsWith('*/')) {
      const hours = hour.substring(2);
      return `Every ${hours} hours`;
    }

    // Daily at specific time
    if (minute === '0' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      const hourNum = parseInt(hour);
      return `Daily at ${hourNum}:00 UTC`;
    }

    return cron;
  }

  // Get next run time estimate (simplified - just shows the schedule)
  function getNextRunDescription(schedule: string): string {
    const readable = parseCronSchedule(schedule);
    if (readable !== schedule) {
      return readable;
    }
    return `Cron: ${schedule}`;
  }
</script>

<SettingsCard
  title={t(m.settings_status_scheduled_title)}
  description={t(m.settings_status_scheduled_description)}
>
  {#if loading}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>{t(m.settings_status_scheduled_error_loading)}: {error}</span>
    </div>
  {:else if status?.system?.scheduled_jobs}
    {@const jobs = status.system.scheduled_jobs}
    {#if jobs.length === 0}
      <div class="text-center py-8 text-base-content/60">
        <Calendar class="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>{t(m.settings_status_scheduled_no_tasks)}</p>
      </div>
    {:else}
      <div class="space-y-3">
        {#each jobs as job}
          {@const config = jobConfig[job.name] || {
            icon: Clock,
            label: job.name,
            color: 'text-base-content',
          }}
          {@const Icon = config.icon}
          <div
            class="rounded-lg border border-base-300 bg-base-100 p-4 w-full"
            use:tooltip={job.description}
          >
            <div class="flex items-start justify-between">
              <div class="flex items-start gap-3 flex-1">
                <div class="rounded-full bg-base-200 p-2 mt-0.5">
                  <Icon class="w-5 h-5 {config.color}" />
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-1">
                    <p class="font-medium">{config.label}</p>
                    {#if job.enabled}
                      <span class="badge badge-success badge-sm gap-1">
                        <CheckCircle class="w-3 h-3" />
                        {t(m.settings_status_features_enabled)}
                      </span>
                    {:else}
                      <span class="badge badge-error badge-sm gap-1">
                        <XCircle class="w-3 h-3" />
                        {t(m.settings_status_features_disabled)}
                      </span>
                    {/if}
                  </div>
                  <p class="text-sm text-base-content/70 mb-2">{job.description}</p>
                  <div class="flex flex-wrap items-center gap-4 text-xs text-base-content/60">
                    <div class="flex items-center gap-1.5">
                      <Clock class="w-3.5 h-3.5" />
                      <span>{getNextRunDescription(job.schedule)}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                      <Zap class="w-3.5 h-3.5" />
                      <code class="px-1.5 py-0.5 rounded bg-base-200">{job.schedule}</code>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  {:else}
    <div class="alert alert-info">
      <span>{t(m.settings_status_scheduled_no_data)}</span>
    </div>
  {/if}
</SettingsCard>
