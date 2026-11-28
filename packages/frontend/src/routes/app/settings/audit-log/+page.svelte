<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import {
    FileClock,
    Plus,
    Edit,
    Trash,
    AlertCircle,
    Download,
    Filter,
    RotateCcw,
  } from '@lucide/svelte';
  import {
    listAuditLogs,
    getAuditLogStats,
    checkAuditLogStatus,
    downloadAuditLogCsv,
  } from '$lib/api/client';
  import type { AuditLogResource, AuditLogStats } from '$shared/types';
  import { formatRelativeTime } from '$lib/utils/format';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import Pagination from '$lib/components/images/Pagination.svelte';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let loading = $state(true);
  let auditEnabled = $state(true);
  let logs = $state<AuditLogResource[]>([]);
  let stats = $state<AuditLogStats | null>(null);
  let nextCursor = $state<string | null>(null);
  let loadingMore = $state(false);
  let downloading = $state(false);

  // Filters
  let filterAction = $state<string>('');
  let filterResourceType = $state<string>('');
  let filterStatus = $state<string>('');
  let filterDateFrom = $state<string>('');
  let filterDateTo = $state<string>('');
  let showFilters = $state(false);

  onMount(async () => {
    await Promise.all([loadAuditLogs(), loadStats(), checkStatus()]);
    loading = false;
  });

  async function checkStatus() {
    try {
      const result = await checkAuditLogStatus();
      auditEnabled = result.enabled;
    } catch (err) {
      handleError(err, { operation: 'Check audit log status', component: 'AuditLogPage' });
    }
  }

  async function loadAuditLogs(append = false) {
    if (!auditEnabled) return;

    if (append) {
      loadingMore = true;
    } else {
      loading = true;
      logs = [];
      nextCursor = null;
    }

    try {
      const result = await listAuditLogs({
        limit: 50,
        cursor: append && nextCursor ? nextCursor : undefined,
        action: filterAction || undefined,
        resource_type: filterResourceType || undefined,
        status: filterStatus || undefined,
        date_from: filterDateFrom || undefined,
        date_to: filterDateTo || undefined,
      });

      if (append) {
        logs = [...logs, ...result.data];
      } else {
        logs = result.data;
      }

      nextCursor = result.next_cursor;
    } catch (err) {
      // Check if audit logging was disabled (503 status)
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 503) {
        auditEnabled = false;
        return;
      }
      handleError(err, {
        operation: 'Load audit logs',
        component: 'AuditLogPage',
        toast: 'Failed to load audit logs',
      });
    } finally {
      loading = false;
      loadingMore = false;
    }
  }

  async function loadStats() {
    if (!auditEnabled) return;

    try {
      stats = await getAuditLogStats(30);
    } catch (err) {
      // Check if audit logging was disabled (503 status)
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 503) {
        auditEnabled = false;
        return;
      }
      handleError(err, { operation: 'Load audit log stats', component: 'AuditLogPage' });
    }
  }

  function handleLoadMore() {
    loadAuditLogs(true);
  }

  async function handleExport() {
    downloading = true;
    try {
      const blob = await downloadAuditLogCsv({
        action: filterAction || undefined,
        resource_type: filterResourceType || undefined,
        status: filterStatus || undefined,
        date_from: filterDateFrom || undefined,
        date_to: filterDateTo || undefined,
      });

      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-log-${new Date().toISOString().substring(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success(t(m.settings_audit_log_export_success));
    } catch (err) {
      // Check if audit logging was disabled (503 status)
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 503) {
        auditEnabled = false;
        toast.error(t(m.settings_audit_log_disabled_title));
        return;
      }
      handleError(err, {
        operation: 'Export audit log',
        component: 'AuditLogPage',
        toast: 'Failed to export audit log',
      });
    } finally {
      downloading = false;
    }
  }

  function handleFilterChange() {
    loadAuditLogs();
  }

  function clearFilters() {
    filterAction = '';
    filterResourceType = '';
    filterStatus = '';
    filterDateFrom = '';
    filterDateTo = '';
    loadAuditLogs();
  }

  function getActionBadgeClass(action: string): string {
    const classes: Record<string, string> = {
      create: 'badge-success',
      update: 'badge-info',
      delete: 'badge-error',
      restore: 'badge-warning',
    };
    return classes[action] || 'badge-neutral';
  }

  function getStatusBadgeClass(status: string): string {
    return status === 'success' ? 'badge-success' : 'badge-error';
  }

  function getActionIcon(action: string): typeof FileClock {
    const icons: Record<string, typeof FileClock> = {
      create: Plus,
      update: Edit,
      delete: Trash,
      restore: RotateCcw,
    };
    return icons[action] || FileClock;
  }
</script>

<PageMeta route="settings-audit-log" />

<div id="audit-overview" class="space-y-6">
  <!-- Header -->
  <div class="flex items-center justify-end mt-0 xl:mt-[-2rem]">
    {#if auditEnabled && !loading}
      <button class="btn btn-primary btn-sm" onclick={handleExport} disabled={downloading}>
        {#if downloading}
          <span class="loading loading-spinner loading-sm"></span>
        {:else}
          <Download class="w-4 h-4" />
        {/if}
        {t(m.settings_audit_log_export)}
      </button>
    {/if}
  </div>

  {#if !auditEnabled}
    <!-- Disabled State -->
    <div class="alert alert-warning">
      <AlertCircle class="w-5 h-5" />
      <div>
        <p class="font-semibold">{t(m.settings_audit_log_disabled_title)}</p>
        <p class="text-sm opacity-90">
          {t(m.settings_audit_log_disabled_description)}
        </p>
      </div>
    </div>
  {:else if loading}
    <LoadingSpinner />
  {:else}
    <!-- Stats Cards -->
    {#if stats}
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div class="stat bg-base-200 rounded-lg">
          <div class="stat-title">{t(m.settings_audit_log_total_entries)}</div>
          <div class="stat-value text-2xl">{stats.total_entries}</div>
          <div class="stat-desc">{t(m.settings_audit_log_last_30_days)}</div>
        </div>
        <div class="stat bg-base-200 rounded-lg">
          <div class="stat-title">{t(m.settings_audit_log_additions)}</div>
          <div class="stat-value text-2xl text-success">{stats.additions}</div>
          <div class="stat-desc">{t(m.settings_audit_log_created)}</div>
        </div>
        <div class="stat bg-base-200 rounded-lg">
          <div class="stat-title">{t(m.settings_audit_log_updates)}</div>
          <div class="stat-value text-2xl text-info">{stats.updates}</div>
          <div class="stat-desc">{t(m.settings_audit_log_modified)}</div>
        </div>
        <div class="stat bg-base-200 rounded-lg">
          <div class="stat-title">{t(m.settings_audit_log_deletions)}</div>
          <div class="stat-value text-2xl text-error">{stats.deletions}</div>
          <div class="stat-desc">{t(m.settings_audit_log_removed)}</div>
        </div>
        <div class="stat bg-base-200 rounded-lg">
          <div class="stat-title">{t(m.settings_audit_log_failed_ops)}</div>
          <div class="stat-value text-2xl text-warning">{stats.failed_operations}</div>
          <div class="stat-desc">{t(m.settings_audit_log_errors)}</div>
        </div>
      </div>
    {/if}

    <!-- Filters -->
    <div class="flex items-center justify-end">
      <button class="btn btn-sm w-fit" onclick={() => (showFilters = !showFilters)}>
        <Filter class="w-4 h-4" />
        {showFilters ? t(m.settings_audit_log_hide_filters) : t(m.settings_audit_log_show_filters)}
      </button>
    </div>
    {#if showFilters}
      <div id="audit-filters" class="card bg-base-200">
        <div class="card-body">
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
            <div class="form-control">
              <label class="label" for="filter-action">
                <span class="label-text">{t(m.settings_audit_log_filter_action)}</span>
              </label>
              <select
                id="filter-action"
                class="select select-bordered select-sm"
                bind:value={filterAction}
                onchange={handleFilterChange}
              >
                <option value="">{t(m.settings_audit_log_filter_all_actions)}</option>
                <option value="create">{t(m.settings_audit_log_filter_create)}</option>
                <option value="update">{t(m.settings_audit_log_filter_update)}</option>
                <option value="delete">{t(m.settings_audit_log_filter_delete)}</option>
                <option value="restore">{t(m.settings_audit_log_filter_restore)}</option>
              </select>
            </div>

            <div class="form-control">
              <label class="label" for="filter-resource">
                <span class="label-text">{t(m.settings_audit_log_filter_resource_type)}</span>
              </label>
              <select
                id="filter-resource"
                class="select select-bordered select-sm"
                bind:value={filterResourceType}
                onchange={handleFilterChange}
              >
                <option value="">{t(m.settings_audit_log_filter_all_types)}</option>
                <option value="image">{t(m.settings_audit_log_resource_image)}</option>
                <option value="album">{t(m.settings_audit_log_resource_album)}</option>
                <option value="tag">{t(m.settings_audit_log_resource_tag)}</option>
                <option value="api_key">{t(m.settings_audit_log_resource_api_key)}</option>
                <option value="backup_config">
                  {t(m.settings_audit_log_resource_backup_config)}
                </option>
                <option value="favourite">{t(m.settings_audit_log_resource_favourite)}</option>
              </select>
            </div>

            <div class="form-control">
              <label class="label" for="filter-status">
                <span class="label-text">{t(m.settings_audit_log_filter_status_label)}</span>
              </label>
              <select
                id="filter-status"
                class="select select-bordered select-sm"
                bind:value={filterStatus}
                onchange={handleFilterChange}
              >
                <option value="">{t(m.settings_audit_log_filter_all_statuses)}</option>
                <option value="success">{t(m.settings_audit_log_filter_success)}</option>
                <option value="failed">{t(m.settings_audit_log_filter_failed)}</option>
              </select>
            </div>

            <div class="form-control">
              <label class="label" for="filter-date-from">
                <span class="label-text">{t(m.settings_audit_log_filter_from_date)}</span>
              </label>
              <input
                id="filter-date-from"
                type="date"
                class="input input-bordered input-sm"
                bind:value={filterDateFrom}
                onchange={handleFilterChange}
              />
            </div>

            <div class="form-control">
              <label class="label" for="filter-date-to">
                <span class="label-text">{t(m.settings_audit_log_filter_to_date)}</span>
              </label>
              <input
                id="filter-date-to"
                type="date"
                class="input input-bordered input-sm"
                bind:value={filterDateTo}
                onchange={handleFilterChange}
              />
            </div>

            <div class="form-control pt-8">
              <button class="btn btn-sm btn-ghost" onclick={clearFilters}>
                {t(m.settings_audit_log_clear_filters)}
              </button>
            </div>
          </div>
        </div>
      </div>
    {/if}
    <!-- Audit Log Table -->
    {#if logs.length === 0}
      <div class="card bg-base-200">
        <div class="card-body text-center py-12">
          <FileClock class="w-16 h-16 mx-auto opacity-30 mb-4" />
          <p class="text-lg opacity-70">{t(m.settings_audit_log_empty_no_entries)}</p>
          <p class="text-sm opacity-50">{t(m.settings_audit_log_empty_changes_appear)}</p>
        </div>
      </div>
    {:else}
      <div class="card bg-base-200">
        <div class="overflow-x-auto">
          <table class="table table-sm md:table-md">
            <thead>
              <tr>
                <th class="whitespace-nowrap">{t(m.settings_audit_log_table_time)}</th>
                <th class="whitespace-nowrap">{t(m.settings_audit_log_table_action)}</th>
                <th class="whitespace-nowrap">{t(m.settings_audit_log_table_resource)}</th>
                <th class="whitespace-nowrap">{t(m.settings_audit_log_table_status)}</th>
                <th class="w-full">{t(m.settings_audit_log_table_description)}</th>
              </tr>
            </thead>
            <tbody>
              {#each logs as log (log.id)}
                {@const ActionIcon = getActionIcon(log.action)}
                <tr>
                  <td class="whitespace-nowrap">
                    <div class="tooltip" data-tip={new Date(log.created_at).toLocaleString()}>
                      {formatRelativeTime(log.created_at)}
                    </div>
                  </td>
                  <td class="whitespace-nowrap">
                    <div class="badge badge-sm gap-1 {getActionBadgeClass(log.action)}">
                      <ActionIcon class="w-3 h-3" />
                      {log.action}
                    </div>
                  </td>
                  <td class="whitespace-nowrap">
                    <span class="font-mono text-xs opacity-70">{log.resource_type}</span>
                    {#if log.resource_id}
                      {#if log.resource_type === 'image'}
                        <a
                          href="/app/search?q={log.resource_id}&go-to-first=true"
                          class="block text-xs opacity-50 hover:opacity-100 hover:underline transition-opacity truncate max-w-[120px]"
                          title={log.resource_id}
                        >
                          {log.resource_id}
                        </a>
                      {:else}
                        <span
                          class="block text-xs opacity-50 truncate max-w-[120px]"
                          title={log.resource_id}
                        >
                          {log.resource_id}
                        </span>
                      {/if}
                    {/if}
                  </td>
                  <td class="whitespace-nowrap">
                    <div class="badge badge-sm {getStatusBadgeClass(log.status)}">
                      {log.status}
                    </div>
                  </td>
                  <td>
                    <div class="max-w-3xs xl:max-w-xs truncate" title={log.description}>
                      {log.description}
                    </div>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Pagination -->
      <Pagination
        hasMore={!!nextCursor}
        loading={loadingMore}
        onLoadMore={handleLoadMore}
        totalShown={logs.length}
        compact={true}
      />
    {/if}
  {/if}
</div>
