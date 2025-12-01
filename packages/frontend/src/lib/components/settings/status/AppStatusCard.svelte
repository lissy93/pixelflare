<script lang="ts">
  import {
    CheckCircle,
    XCircle,
    AlertTriangle,
    Database,
    HardDrive,
    Zap,
    Brain,
    Network,
    MessageSquare,
    ShieldCheck,
  } from 'lucide-svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import type { StatusResponse } from '@pixflare/shared/types';

  interface Props {
    status: StatusResponse | null;
    loading?: boolean;
    error?: string | null;
  }

  const { status, loading = false, error = null }: Props = $props();

  // Map dependency names to icons and labels
  const dependencyConfig = {
    database: { icon: Database, label: 'Database (D1)' },
    storage: { icon: HardDrive, label: 'Storage (R2)' },
    cache: { icon: Zap, label: 'Cache (KV)' },
    analytics: { icon: Network, label: 'Analytics Engine' },
    ai: { icon: Brain, label: 'Workers AI' },
    vectorize: { icon: MessageSquare, label: 'Vectorize' },
    queues: { icon: MessageSquare, label: 'Queues' },
    turnstile: { icon: ShieldCheck, label: 'Turnstile Captcha' },
  };

  // Get status badge color
  function getStatusColor(overallStatus: string | undefined) {
    if (overallStatus === 'ok') return 'badge-success';
    if (overallStatus === 'degraded') return 'badge-warning';
    return 'badge-error';
  }

  // Get status text
  function getStatusText(overallStatus: string | undefined) {
    if (overallStatus === 'ok') return 'All Systems Operational';
    if (overallStatus === 'degraded') return 'Degraded Performance';
    return 'System Issues Detected';
  }
</script>

<SettingsCard title="System Status" description="Health status of all system dependencies">
  {#if loading}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>Failed to load system status: {error}</span>
    </div>
  {:else if status}
    <!-- Overall Status Badge -->
    <div
      class="mb-3 flex items-center justify-between px-4 py-2 rounded
      bg-{status.status == 'ok' ? 'green' : status.status === 'error' ? 'red' : 'yellow'}-400/10"
    >
      <div class="flex items-center gap-3">
        {#if status.status === 'ok'}
          <CheckCircle class="w-6 h-6 text-success" />
        {:else if status.status === 'degraded'}
          <AlertTriangle class="w-6 h-6 text-warning" />
        {:else}
          <XCircle class="w-6 h-6 text-error" />
        {/if}
        <div>
          <p class="text-lg font-semibold">{getStatusText(status.status)}</p>
          <p class="text-sm text-base-content/60">
            Last checked: {new Date(status.timestamp).toLocaleString()}
          </p>
        </div>
      </div>
      <span class="badge {getStatusColor(status.status)} badge-lg capitalize">{status.status}</span>
    </div>

    <!-- Dependencies Grid -->
    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each Object.entries(status.dependencies) as [key, dep]}
        {@const config = dependencyConfig[key as keyof typeof dependencyConfig]}
        {@const Icon = config?.icon}
        {#if config && Icon}
          <div class="rounded-lg border border-base-300 bg-base-100 p-4">
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="rounded-full bg-base-200 p-2">
                  <Icon class="w-4 h-4" />
                </div>
                <div>
                  <p class="font-medium text-sm">{config.label}</p>
                  {#if dep.latency_ms !== undefined}
                    <p class="text-xs text-base-content/60">{dep.latency_ms}ms</p>
                  {/if}
                </div>
              </div>
              {#if dep.ok}
                <CheckCircle class="w-5 h-5 text-success" />
              {:else}
                <XCircle class="w-5 h-5 text-error" />
              {/if}
            </div>
            {#if dep.error}
              <p class="mt-2 text-xs text-error">{dep.error}</p>
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="alert alert-info">
      <span>No status information available</span>
    </div>
  {/if}
</SettingsCard>
