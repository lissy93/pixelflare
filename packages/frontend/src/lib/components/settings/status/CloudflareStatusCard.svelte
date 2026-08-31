<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import {
    CheckCircle,
    XCircle,
    TriangleAlert,
    Cloud,
    Globe,
    Zap,
    HardDrive,
    Database,
    FileCode,
    ExternalLink,
    Network,
    Brain,
    MessageSquare,
    ShieldCheck,
    Code,
    ChevronDown,
    ChevronUp,
    Wrench,
  } from '@lucide/svelte';
  import SettingsCard from '../SettingsCard.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { fadeIn } from '$lib/actions/fadeIn';
  import { handleWarn } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface CloudflareStatus {
    page: {
      name: string;
      url: string;
      updated_at: string;
    };
    status: {
      indicator: 'none' | 'minor' | 'major' | 'critical';
      description: string;
    };
    components: Array<{
      id: string;
      name: string;
      status:
        | 'operational'
        | 'degraded_performance'
        | 'partial_outage'
        | 'major_outage'
        | 'under_maintenance';
      description: string | null;
      group?: boolean;
      group_id?: string | null;
    }>;
    incidents: Array<{
      id: string;
      name: string;
      status: string;
      impact: 'none' | 'minor' | 'major' | 'critical';
      created_at: string;
      shortlink: string;
    }>;
    scheduled_maintenances: Array<{
      id: string;
      name: string;
      status: string;
      impact: 'none' | 'minor' | 'major' | 'critical';
      scheduled_for: string;
      scheduled_until: string;
      shortlink: string;
    }>;
  }

  let status = $state<CloudflareStatus | null>(null);
  let loading = $state(true);
  let error = $state<string | null>(null);
  let refreshInterval: ReturnType<typeof setInterval> | null = null;
  let showCoreServices = $state(false);
  let showIncidents = $state(false);
  let showMaintenance = $state(false);
  let showAllServices = $state(false);

  // Key Cloudflare services to display (services used by Pixelflare)
  const keyServices = [
    { name: 'Cloudflare CDN', icon: Cloud, aliases: ['CDN'] },
    { name: 'DNS', icon: Globe, aliases: [] },
    { name: 'Cloudflare Workers', icon: Zap, aliases: ['Workers'] },
    { name: 'R2', icon: HardDrive, aliases: [] },
    { name: 'D1', icon: Database, aliases: [] },
    { name: 'Cloudflare Pages', icon: FileCode, aliases: ['Pages'] },
    { name: 'Workers KV', icon: Zap, aliases: ['KV'] },
    { name: 'Analytics Engine', icon: Network, aliases: ['Analytics'] },
    { name: 'Workers AI', icon: Brain, aliases: ['AI', 'Workers AI'] },
    { name: 'Vectorize', icon: MessageSquare, aliases: [] },
    { name: 'Queues', icon: MessageSquare, aliases: [] },
    { name: 'Turnstile', icon: ShieldCheck, aliases: [] },
    { name: 'API', icon: Code, aliases: ['Cloudflare API'] },
  ];

  async function fetchCloudflareStatus() {
    try {
      loading = true;
      error = null;

      const response = await fetch('https://www.cloudflarestatus.com/api/v2/summary.json');

      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
      }

      status = await response.json();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Unknown error occurred';
      handleWarn(err, { operation: 'fetch Cloudflare status', component: 'CloudflareStatusCard' });
    } finally {
      loading = false;
    }
  }

  const STATUS_CONFIG = {
    indicator: {
      none: { badge: 'badge-success', icon: CheckCircle, bg: 'green' },
      minor: { badge: 'badge-warning', icon: TriangleAlert, bg: 'yellow' },
      major: { badge: 'badge-warning', icon: TriangleAlert, bg: 'yellow' },
      critical: { badge: 'badge-error', icon: XCircle, bg: 'red' },
    },
    component: {
      operational: { color: 'text-success', icon: CheckCircle, text: 'Operational' },
      degraded_performance: { color: 'text-warning', icon: TriangleAlert, text: 'Degraded' },
      partial_outage: { color: 'text-error', icon: XCircle, text: 'Partial Outage' },
      major_outage: { color: 'text-error', icon: XCircle, text: 'Major Outage' },
      under_maintenance: { color: 'text-info', icon: TriangleAlert, text: 'Maintenance' },
    },
    impact: {
      none: 'badge-info',
      minor: 'badge-warning',
      major: 'badge-warning',
      critical: 'badge-error',
    },
  } as const;

  const getIndicatorConfig = (indicator: string) =>
    STATUS_CONFIG.indicator[indicator as keyof typeof STATUS_CONFIG.indicator] ||
    STATUS_CONFIG.indicator.critical;

  const getComponentConfig = (status: string) =>
    STATUS_CONFIG.component[status as keyof typeof STATUS_CONFIG.component] ||
    STATUS_CONFIG.component.operational;

  const getImpactBadge = (impact: string) =>
    STATUS_CONFIG.impact[impact as keyof typeof STATUS_CONFIG.impact] || STATUS_CONFIG.impact.none;

  const getBgClass = (bg: string) => {
    const bgMap: Record<string, string> = {
      green: 'bg-green-400/10',
      yellow: 'bg-yellow-400/10',
      red: 'bg-red-400/10',
    };
    return bgMap[bg] || 'bg-gray-400/10';
  };

  const findComponent = (service: { name: string; aliases: string[] }) =>
    status?.components.find(
      (c) =>
        !c.group &&
        (c.name.toLowerCase().includes(service.name.toLowerCase()) ||
          service.name.toLowerCase().includes(c.name.toLowerCase()) ||
          service.aliases.some((alias) => c.name.toLowerCase().includes(alias.toLowerCase())))
    );

  onMount(() => {
    // Initial fetch
    fetchCloudflareStatus();

    // Handle visibility changes to pause/resume auto-refresh
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Resume refreshing when page becomes visible
        if (!refreshInterval) {
          refreshInterval = setInterval(fetchCloudflareStatus, 60000);
        }
      } else {
        // Pause refreshing when page is hidden
        if (refreshInterval) {
          clearInterval(refreshInterval);
          refreshInterval = null;
        }
      }
    };

    // Start auto-refresh if page is visible
    if (document.visibilityState === 'visible') {
      refreshInterval = setInterval(fetchCloudflareStatus, 60000);
    }

    // Listen for visibility changes
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Cleanup
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  });

  onDestroy(() => {
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
  });
</script>

<SettingsCard
  title={t(m.settings_status_cloudflare_title)}
  description={t(m.settings_status_cloudflare_description)}
>
  {#if loading && !status}
    <div class="flex items-center justify-center py-8">
      <span class="loading loading-spinner loading-lg"></span>
    </div>
  {:else if error && !status}
    <div class="alert alert-error">
      <XCircle class="w-5 h-5" />
      <span>Failed to load Cloudflare status: {error}</span>
    </div>
  {:else if status}
    {@const indicatorConfig = getIndicatorConfig(status.status.indicator)}
    {@const IndicatorIcon = indicatorConfig.icon}

    <!-- Overall Status Badge -->
    <div
      class="mb-3 flex items-center justify-between px-4 py-2 rounded {getBgClass(
        indicatorConfig.bg
      )}"
    >
      <div class="flex items-center gap-3">
        <IndicatorIcon class="w-6 h-6 {indicatorConfig.badge.replace('badge-', 'text-')}" />
        <div>
          <p class="text-lg font-semibold">{status.status.description}</p>
          <p class="text-sm text-base-content/60">
            Last updated: {new Date(status.page.updated_at).toLocaleString()}
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2">
        {#if status.incidents?.length}
          <span class="badge badge-error">
            {status.incidents.length} incident{status.incidents.length > 1 ? 's' : ''}
          </span>
        {/if}
        <span class="badge {indicatorConfig.badge} badge-lg capitalize">
          {status.status.indicator === 'none' ? 'operational' : status.status.indicator}
        </span>
      </div>
    </div>

    <!-- Core Services -->
    <div class="rounded-lg border border-base-300 bg-base-100">
      {@render collapsibleHeader(
        Network,
        `Core Services (${keyServices.length})`,
        showCoreServices,
        () => (showCoreServices = !showCoreServices),
        'text-indigo-400'
      )}
      {#if showCoreServices}
        <div class="border-t border-base-300 p-4">
          <div class="grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {#each keyServices as service}
              {@const component = findComponent(service)}
              {@const config = component ? getComponentConfig(component.status) : null}
              {@const Icon = service.icon}
              {@const StatusIcon = config?.icon || CheckCircle}
              <div
                class="rounded-lg border border-base-300 bg-base-200 p-4"
                use:tooltip={component?.description || ''}
                use:fadeIn
              >
                <div class="flex items-start justify-between">
                  <div class="flex items-center gap-3">
                    <div class="rounded-full bg-base-200 p-2">
                      <Icon class="w-5 h-5" />
                    </div>
                    <div>
                      <p class="font-medium text-sm">{service.name}</p>
                      <p class="text-xs {config?.color || 'text-base-content/60'}">
                        {config?.text || 'No data'}
                      </p>
                    </div>
                  </div>
                  <StatusIcon class="w-5 h-5 {config?.color || 'text-base-content/60'}" />
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    {#snippet collapsibleHeader(
      Icon: typeof Cloud,
      title: string,
      isOpen: boolean,
      toggle: () => void,
      iconColor: string
    )}
      <button
        class="w-full flex items-center justify-between p-4 hover:bg-base-300 transition-colors"
        onclick={toggle}
      >
        <div class="flex items-center gap-3">
          <Icon class="w-5 h-5 {iconColor}" />
          <span class="font-medium">{title}</span>
        </div>
        {#if isOpen}
          <ChevronUp class="w-5 h-5" />
        {:else}
          <ChevronDown class="w-5 h-5" />
        {/if}
      </button>
    {/snippet}

    <!-- Recent Incidents -->
    {#if status.incidents?.length}
      <div class="mt-4 rounded-lg border border-base-300 bg-base-100">
        {@render collapsibleHeader(
          TriangleAlert,
          `Recent Incidents (${status.incidents.length})`,
          showIncidents,
          () => (showIncidents = !showIncidents),
          'text-warning'
        )}
        {#if showIncidents}
          <div class="border-t border-base-300 p-4 space-y-3 grid">
            {#each status.incidents as incident}
              <div
                class="rounded-lg bg-base-200 p-3"
                use:tooltip={`Created: ${new Date(incident.created_at).toLocaleString()}`}
                use:fadeIn
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex-1">
                    <div class="flex items-center gap-2">
                      <p class="font-medium text-sm">{incident.name}</p>
                      <span class="badge badge-xs {getImpactBadge(incident.impact)}">
                        {incident.impact}
                      </span>
                    </div>
                    <p class="text-xs text-base-content/60 mt-1">Status: {incident.status}</p>
                  </div>
                  <a
                    href={incident.shortlink}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-ghost btn-xs"
                    use:tooltip={'View details'}
                  >
                    <ExternalLink class="w-3 h-3" />
                  </a>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <!-- Scheduled Maintenance -->
    {#if status.scheduled_maintenances?.length}
      <div class="mt-4 rounded-lg border border-base-300 bg-base-100">
        {@render collapsibleHeader(
          Wrench,
          `Scheduled Maintenance (${status.scheduled_maintenances.length})`,
          showMaintenance,
          () => (showMaintenance = !showMaintenance),
          'text-info'
        )}
        {#if showMaintenance}
          <div
            class="border-t border-base-300 p-4 space-y-3 grid grid-cols-1 xl:grid-cols-2 gap-2 max-h-128 overflow-x-hidden overflow-y-auto"
          >
            {#each status.scheduled_maintenances as maintenance}
              <div
                class="rounded-lg bg-base-200 p-3 m-0"
                use:tooltip={`${new Date(maintenance.scheduled_for).toLocaleString()} - ${new Date(maintenance.scheduled_until).toLocaleString()}`}
                use:fadeIn
              >
                <div class="flex items-start justify-between gap-3">
                  <div class="flex-1">
                    <div class="flex items-center gap-2">
                      <p class="font-medium text-sm">{maintenance.name}</p>
                      <span class="badge badge-xs badge-info">{maintenance.status}</span>
                    </div>
                    <p class="text-xs text-base-content/60 mt-1">
                      {new Date(maintenance.scheduled_for).toLocaleDateString()}
                    </p>
                  </div>
                  <a
                    href={maintenance.shortlink}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="btn btn-ghost btn-xs"
                    use:tooltip={'View details'}
                  >
                    <ExternalLink class="w-3 h-3" />
                  </a>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/if}

    <!-- All Services -->
    <div class="mt-4 rounded-lg border border-base-300 bg-base-100">
      {@render collapsibleHeader(
        Cloud,
        `All Services (${status.components.filter((c) => !c.group).length})`,
        showAllServices,
        () => (showAllServices = !showAllServices),
        'text-pink-400'
      )}
      {#if showAllServices}
        <div class="border-t border-base-300 p-4">
          <div
            class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-128 overflow-x-hidden overflow-y-auto"
          >
            {#each status.components.filter((c) => !c.group) as component}
              {@const config = getComponentConfig(component.status)}
              {@const StatusIcon = config.icon}
              <div
                class="flex items-center justify-between rounded-lg bg-base-200 p-2"
                use:tooltip={component.description || ''}
                use:fadeIn
              >
                <span class="text-sm truncate">{component.name}</span>
                <StatusIcon class="w-4 h-4 {config.color} flex-shrink-0" />
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>

    <!-- Status Page Link -->
    <div class="mt-3 flex justify-end">
      <a
        href={status.page.url}
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-ghost btn-sm gap-2"
      >
        View Full Status Page
        <ExternalLink class="w-4 h-4" />
      </a>
    </div>
  {:else}
    <div class="alert alert-info">
      <span>{t(m.status_noStatusInfo)}</span>
    </div>
  {/if}
</SettingsCard>
