<script lang="ts">
  import { onMount } from 'svelte';
  import { Edit, Trash2, TestTube2, CircleCheck, CircleX } from 'lucide-svelte';
  import LoadingSpinner from '$lib/components/ui/LoadingSpinner.svelte';
  import ConfirmDialog from '$lib/components/ui/ConfirmDialog.svelte';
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

  onMount(async () => {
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
    } catch (err: any) {
      if (err?.status !== 404) {
        handleError(err, {
          operation: 'Load S3 backup config',
          component: 'S3ConfigWrapper',
        });
        toast.fromError(err);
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
      });
      toast.fromError(err);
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
      });
      toast.fromError(err);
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
      });
      toast.fromError(err);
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
      });
      toast.fromError(err);
    }
  }

  function cancelDelete() {
    showDeleteDialog = false;
  }
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between flex-col sm:flex-row gap-4">
    <h2 class="text-xl font-semibold">S3 Backup</h2>
    {#if config && !editing}
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-sm btn-secondary gap-2"
          onclick={handleTest}
          disabled={testing}
        >
          <TestTube2 class="w-4 h-4" />
          {testing ? 'Testing...' : 'Test Connection'}
        </button>
        <button type="button" class="btn btn-sm btn-secondary gap-2" onclick={handleEditClick}>
          <Edit class="w-4 h-4" />
          Edit
        </button>
        <button
          type="button"
          class="btn btn-sm btn-error btn-outline gap-2"
          onclick={handleDeleteClick}
        >
          <Trash2 class="w-4 h-4" />
          Delete
        </button>
      </div>
    {/if}
  </div>

  {#if loading}
    <LoadingSpinner />
  {:else if !config || editing}
    <div class="card bg-base-200">
      <div class="card-body">
        {#if !config}
          <div class="mb-4">
            <h3 class="font-semibold mb-2">Automatic Backup to S3</h3>
            <p class="text-sm opacity-70">
              Configure automatic backup of your images to any S3-compatible storage service (AWS
              S3, Cloudflare R2, MinIO, etc.). Images will be synced in the background after upload.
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
            S3 backup is configured but currently disabled. Enable it in the configuration to start
            syncing.
          </span>
        </div>
      {/if}

      {#if stats}
        <S3SyncStatus {config} {stats} {syncing} onSync={handleSync} />
      {/if}

      <div class="card bg-base-200">
        <div class="card-body p-4 space-y-2">
          <h3 class="font-semibold text-sm">Configuration</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <span class="opacity-70">Endpoint:</span>
              <span class="font-medium ml-2">{config.s3_endpoint}</span>
            </div>
            <div>
              <span class="opacity-70">Region:</span>
              <span class="font-medium ml-2">{config.s3_region}</span>
            </div>
            <div>
              <span class="opacity-70">Bucket:</span>
              <span class="font-medium ml-2 font-mono">{config.s3_bucket}</span>
            </div>
            {#if config.s3_path_prefix}
              <div>
                <span class="opacity-70">Path Prefix:</span>
                <span class="font-medium ml-2 font-mono">{config.s3_path_prefix}</span>
              </div>
            {/if}
            <div class="md:col-span-2">
              <span class="opacity-70">Status:</span>
              <span class="ml-2 inline-flex items-center gap-1">
                {#if config.enabled}
                  <CircleCheck class="w-4 h-4 text-success" />
                  <span class="font-medium text-success">Enabled</span>
                {:else}
                  <CircleX class="w-4 h-4 text-warning" />
                  <span class="font-medium text-warning">Disabled</span>
                {/if}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/if}
</div>

<ConfirmDialog
  bind:isOpen={showDeleteDialog}
  title="Delete S3 Backup Configuration?"
  message="This will remove your S3 backup configuration. Previously synced files in S3 will not be deleted, but future uploads will not be backed up. This action cannot be undone."
  confirmLabel="Delete Configuration"
  cancelLabel="Cancel"
  variant="danger"
  onConfirm={confirmDelete}
  onCancel={cancelDelete}
/>
