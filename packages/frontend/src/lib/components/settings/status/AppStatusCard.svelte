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
    Sparkles,
    Layers,
    ShieldCheck,
    FileCode,
    Ban,
    Timer,
  } from 'lucide-svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { DEPENDENCY_SERVICES } from '@pixflare/config';
  import type { StatusResponse } from '@pixflare/shared/types';
  import type { ComponentType } from 'svelte';
  import type { Icon } from 'lucide-svelte';

  interface Props {
    status: StatusResponse | null;
    loading?: boolean;
    error?: string | null;
  }

  const { status, loading = false, error = null }: Props = $props();

  // Icon mapping for lucide-svelte
  const iconMap: Record<string, ComponentType<Icon>> = {
    Database,
    HardDrive,
    Zap,
    Brain,
    Network,
    Sparkles,
    Layers,
    ShieldCheck,
    FileCode,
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
      {#each DEPENDENCY_SERVICES as service}
        {@const dep = status.dependencies[service.key]}
        {@const Icon = iconMap[service.icon]}
        {@const isConfigured = dep !== undefined}
        {#if Icon}
          <div
            class="rounded-lg border border-base-300 p-4 {isConfigured
              ? 'bg-base-100'
              : 'bg-base-100/80'}"
          >
            <div class="flex items-start justify-between">
              <div class="flex items-center gap-3">
                <div class="rounded-full bg-base-200 p-2 {isConfigured ? '' : 'opacity-50'}">
                  <Icon class="w-5 h-5" />
                </div>
                <div class="flex-1">
                  <div class="flex items-center gap-2 mb-0.5">
                    <p class="font-medium text-sm {isConfigured ? '' : 'text-base-content/60'}">
                      {service.label}
                    </p>
                  </div>
                  <p class="text-xs text-base-content/60 max-w-full">{service.description}</p>
                  <div class="mt-1 flex flex-wrap gap-1 items-center mt-1">
                    {#if !isConfigured}
                      <div class="badge badge-xs badge-ghost">Disabled</div>
                    {/if}
                    {#if isConfigured && dep && dep.latency_ms !== undefined && dep.latency_ms > 0}
                      <div class="badge badge-xs badge-ghost">
                        <Timer class="w-3 h-3" />
                        {dep.latency_ms}ms
                      </div>
                    {/if}
                  </div>
                </div>
              </div>
              {#if isConfigured && dep}
                {#if dep.ok}
                  <CheckCircle class="w-5 h-5 text-success" />
                {:else}
                  <XCircle class="w-5 h-5 text-error" />
                {/if}
              {:else}
                <Ban class="w-5 h-5 text-base-content/30" />
              {/if}
            </div>
            {#if isConfigured && dep?.error}
              <p class="text-xs text-error">{dep.error}</p>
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
