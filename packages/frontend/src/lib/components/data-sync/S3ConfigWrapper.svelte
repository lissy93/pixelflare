<script lang="ts">
  import { onMount } from 'svelte';
  import { Edit, Trash2, TestTube2, CircleCheck, CircleX } from '@lucide/svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
  import FeatureLockedNotice from '$lib/components/common/FeatureLockedNotice.svelte';
  import { t, m } from '$lib/utils/language';
  import {
    getBackupConfig,
    createBackupConfig,
    updateBackupConfig,
    deleteBackupConfig,
    testBackupConnection,
    triggerBackupSync,
    getBackupStats,
  } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import { checkPremiumFeatureAccess } from '$lib/utils/billing';
  import toast from '$lib/components/ui/Toast';
  import type {
    BackupConfigResource,
    BackupStatsResource,
    CreateBackupConfigRequest,
    UpdateBackupConfigRequest,
  } from '$shared/types';
  import S3ConfigForm from './s3-backup/S3ConfigForm.svelte';
  import S3SyncStatus from './s3-backup/S3SyncStatus.svelte';

  let loading = $state(true);
  let config = $state<BackupConfigResource | undefined>();
  let stats = $state<BackupStatsResource | undefined>();
  let saving = $state(false);
  let testing = $state(false);
  let syncing = $state(false);
  let editing = $state(false);
  let showDeleteDialog = $state(false);
  let canAccessFeature = $state(true);
  let checkingAccess = $state(true);

  onMount(async () => {
    const access = await checkPremiumFeatureAccess();
    canAccessFeature = access.canAccess;
    checkingAccess = false;
    await loadConfig();
  });

  async function loadConfig() {
    loading = true;
    try {
      const [configData, statsData] = await Promise.allSettled([
        getBackupConfig(),
        getBackupStats(),
      ]);

      if (configData.status === 'fulfilled') {
        config = configData.value;
      } else if (configData.reason?.status !== 404) {
        throw configData.reason;
      }

      if (statsData.status === 'fulfilled') {
        stats = statsData.value;
      }
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'status' in err && err.status !== 404) {
        handleError(err, {
          operation: 'Load S3 backup config',
          component: 'S3ConfigWrapper',
          toast: 'Failed to load backup configuration',
        });
      }
    } finally {
      loading = false;
    }
  }

  async function handleSave(data: CreateBackupConfigRequest | UpdateBackupConfigRequest) {
    if (saving) return;

    saving = true;
    try {
      if (config) {
        config = await updateBackupConfig(data);
        toast.success('S3 backup configuration updated');
      } else {
        config = await createBackupConfig(data as CreateBackupConfigRequest);
        toast.success('S3 backup configuration created');
      }
      editing = false;
      await loadConfig();
    } catch (err) {
      handleError(err, {
        operation: config ? 'Update S3 backup config' : 'Create S3 backup config',
        component: 'S3ConfigWrapper',
        toast: 'Failed to save backup configuration',
      });
    } finally {
      saving = false;
    }
  }

  async function handleTest() {
    if (testing) return;

    testing = true;
    try {
      const result = await testBackupConnection();

      if (result.success) {
        toast.success('S3 connection test passed!');
      } else {
        toast.error(`Connection test failed: ${result.message || 'Unknown error'}`);
      }

      await loadConfig();
    } catch (err) {
      handleError(err, {
        operation: 'Test S3 connection',
        component: 'S3ConfigWrapper',
        toast: 'Failed to test connection',
      });
    } finally {
      testing = false;
    }
  }

  async function handleSync() {
    if (syncing) return;

    syncing = true;
    try {
      const result = await triggerBackupSync();
      toast.success(`Queued ${result.queued} image${result.queued === 1 ? '' : 's'} for backup`);
      await loadConfig();
    } catch (err) {
      handleError(err, {
        operation: 'Trigger S3 sync',
        component: 'S3ConfigWrapper',
        toast: 'Failed to trigger sync',
      });
    } finally {
      syncing = false;
    }
  }

  function handleEditClick() {
    editing = true;
  }

  function handleCancelEdit() {
    editing = false;
  }

  function handleDeleteClick() {
    showDeleteDialog = true;
  }

  async function confirmDelete() {
    showDeleteDialog = false;
    try {
      await deleteBackupConfig();
      toast.success('S3 backup configuration deleted');
      config = undefined;
      stats = undefined;
      editing = false;
    } catch (err) {
      handleError(err, {
        operation: 'Delete S3 backup config',
        component: 'S3ConfigWrapper',
        toast: 'Failed to delete backup configuration',
      });
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }
</script>

{#if checkingAccess}
  <div class="flex justify-center py-8">
    <span class="loading loading-spinner loading-lg"></span>
  </div>
{:else if !canAccessFeature}
  <FeatureLockedNotice featureName={t(m.s3_backup_title)} />
{:else}
  <div class="flex items-center justify-end flex-col sm:flex-row gap-4 mb-2 mt-0 xl:mt-[-2rem]">
    {#if config && !editing}
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-sm btn-secondary gap-2"
          onclick={handleTest}
          disabled={testing}
        >
          <TestTube2 class="w-4 h-4" />
          {testing ? t(m.s3_backup_testing) : t(m.s3_backup_test_connection)}
        </button>
        <button type="button" class="btn btn-sm btn-secondary gap-2" onclick={handleEditClick}>
          <Edit class="w-4 h-4" />
          {t(m.s3_backup_edit)}
        </button>
        <button
          type="button"
          class="btn btn-sm btn-error btn-outline gap-2"
          onclick={handleDeleteClick}
        >
          <Trash2 class="w-4 h-4" />
          {t(m.s3_backup_delete)}
        </button>
      </div>
    {/if}
  </div>

  {#if loading}
    <LoadingSpinner />
  {:else if !config || editing}
    <div id="s3-config" class="card bg-base-200">
      <div class="card-body">
        {#if !config}
          <div class="mb-4">
            <h3 class="font-semibold mb-2">{t(m.s3_backup_title)}</h3>
            <p class="text-sm opacity-70">
              {t(m.s3_backup_description)}
            </p>
          </div>
        {/if}
        <S3ConfigForm
          {config}
          {saving}
          onSave={handleSave}
          onCancel={editing ? handleCancelEdit : undefined}
        />
      </div>
    </div>
  {:else}
    <div class="space-y-6">
      {#if !config.enabled}
        <div class="alert alert-soft alert-warning">
          <span class="text-sm">
            {t(m.s3_backup_disabled_warning)}
          </span>
        </div>
      {/if}

      {#if stats}
        <div id="s3-sync">
          <S3SyncStatus {config} {stats} {syncing} onSync={handleSync} />
        </div>
      {/if}

      <div id="s3-config" class="card bg-base-200">
        <div class="card-body p-4 space-y-2">
          <h3 class="font-semibold text-sm">{t(m.s3_backup_config_title)}</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <span class="opacity-70">{t(m.s3_backup_endpoint)}</span>
              <span class="font-medium ml-2">{config.s3_endpoint}</span>
            </div>
            <div>
              <span class="opacity-70">{t(m.s3_backup_region)}</span>
              <span class="font-medium ml-2">{config.s3_region}</span>
            </div>
            <div>
              <span class="opacity-70">{t(m.s3_backup_bucket)}</span>
              <span class="font-medium ml-2 font-mono">{config.s3_bucket}</span>
            </div>
            {#if config.s3_path_prefix}
              <div>
                <span class="opacity-70">{t(m.s3_backup_path_prefix)}</span>
                <span class="font-medium ml-2 font-mono">{config.s3_path_prefix}</span>
              </div>
            {/if}
            <div class="md:col-span-2">
              <span class="opacity-70">{t(m.s3_backup_status)}</span>
              <span class="ml-2 inline-flex items-center gap-1">
                {#if config.enabled}
                  <CircleCheck class="w-4 h-4 text-success" />
                  <span class="font-medium text-success">{t(m.s3_backup_enabled)}</span>
                {:else}
                  <CircleX class="w-4 h-4 text-warning" />
                  <span class="font-medium text-warning">{t(m.s3_backup_disabled)}</span>
                {/if}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
{/if}

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title={t(m.s3_backup_delete_title)}
  message={t(m.s3_backup_delete_message)}
  confirmLabel={t(m.s3_backup_delete_config)}
  cancelLabel={t(m.common_cancel)}
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
