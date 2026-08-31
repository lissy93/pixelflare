<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Activity,
    AlertCircle,
    ArrowLeft,
    Plus,
    Pencil,
    Trash2,
    RotateCcw,
    FileClock,
    ExternalLink,
  } from '@lucide/svelte';
  import type { AuditLogTimelineEntry, AuditLogStats } from '@pixflare/shared/types';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import PeriodSelector from '$lib/components/stats/PeriodSelector.svelte';
  import ActivityTimelineChart from '$lib/components/stats/ActivityTimelineChart.svelte';
  import MetricCard from '$lib/components/charts/MetricCard.svelte';
  import { getAuditLogTimeline, getAuditLogStats, checkAuditLogStatus } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';

  let selectedPeriod = $state(30);
  let loading = $state(true);
  let auditLogEnabled = $state<boolean | null>(null);
  let timeline = $state<AuditLogTimelineEntry[]>([]);
  let stats = $state<AuditLogStats | null>(null);

  async function loadData() {
    loading = true;
    try {
      const { enabled } = await checkAuditLogStatus();
      auditLogEnabled = enabled;
      if (enabled) {
        [timeline, stats] = await Promise.all([
          getAuditLogTimeline(selectedPeriod).catch((err) => {
            handleError(err, { operation: 'Load audit log timeline' });
            return [] as AuditLogTimelineEntry[];
          }),
          getAuditLogStats(selectedPeriod).catch((err) => {
            handleError(err, { operation: 'Load audit log stats' });
            return null;
          }),
        ]);
      }
    } finally {
      loading = false;
    }
  }

  $effect(() => {
    void selectedPeriod;
    untrack(() => {
      loadData();
    });
  });
</script>

<PageMeta route="stats" />

<div class="container mx-auto px-4 py-6 max-w-7xl">
  <!-- Header -->
  <div class="mb-6">
    <div class="flex items-center justify-between">
      <div>
        <div class="flex items-center gap-3 mb-1">
          <a href="/app/stats" class="btn btn-ghost btn-sm btn-square">
            <ArrowLeft class="w-4 h-4" />
          </a>
          <h1 class="text-3xl font-bold">Library Activity</h1>
        </div>
        <p class="text-base-content/60 ml-14">Audit log actions over time by type</p>
      </div>

      <PeriodSelector bind:selectedPeriod />
    </div>
  </div>

  {#if auditLogEnabled === false}
    <EmptyState
      icon={Activity}
      title="Audit logging not enabled"
      description="Audit logging is not enabled on this instance. Contact your administrator to enable it."
      showCard={true}
    />
  {:else if auditLogEnabled === null && !loading}
    <EmptyState
      icon={AlertCircle}
      title="Failed to load activity data"
      description="There was an error loading audit log data. Please try again."
      actionText="Retry"
      actionOnClick={loadData}
      variant="error"
      showCard={true}
    />
  {:else}
    <!-- Summary stat cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <MetricCard
        icon={Plus}
        title="Creates"
        value={String(stats?.additions ?? 0)}
        description="items created"
        color="text-success"
        {loading}
      />
      <MetricCard
        icon={Pencil}
        title="Updates"
        value={String(stats?.updates ?? 0)}
        description="items updated"
        color="text-info"
        {loading}
      />
      <MetricCard
        icon={Trash2}
        title="Deletes"
        value={String(stats?.deletions ?? 0)}
        description="items deleted"
        color="text-error"
        {loading}
      />
      <MetricCard
        icon={RotateCcw}
        title="Restores"
        value={String(stats?.restores ?? 0)}
        description="items restored"
        color="text-warning"
        {loading}
      />
    </div>

    <!-- Failed operations warning card (only shown when > 0) -->
    {#if !loading && stats && stats.failed_operations > 0}
      <div class="alert alert-warning mb-6">
        <AlertCircle class="w-5 h-5 shrink-0" />
        <span>
          <strong>{stats.failed_operations}</strong> failed operation{stats.failed_operations === 1
            ? ''
            : 's'} in this period. Check the full audit log for details.
        </span>
      </div>
    {/if}

    <!-- Chart -->
    <ActivityTimelineChart data={timeline} {loading} />

    <!-- Link to full audit log -->
    <div class="card bg-base-200 shadow-sm mt-6">
      <div class="card-body flex flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <FileClock class="w-8 h-8 text-primary shrink-0" />
          <div>
            <p class="font-semibold">Full Audit Log</p>
            <p class="text-sm text-base-content/60">
              Browse every individual event, filter by action or resource type, and export to CSV
            </p>
          </div>
        </div>
        <a href="/app/settings/audit-log" class="btn btn-primary btn-sm shrink-0">
          View Log
          <ExternalLink class="w-4 h-4" />
        </a>
      </div>
    </div>
  {/if}
</div>
