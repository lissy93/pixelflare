<script lang="ts">
  import { Database, HardDrive, KeyRound, Globe, FolderTree, ShieldCheck } from 'lucide-svelte';
  import type { BackupConfigResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    config?: BackupConfigResource;
    saving: boolean;
    onSave: (data: {
      enabled: boolean;
      s3_endpoint: string;
      s3_region: string;
      s3_bucket: string;
      s3_path_prefix?: string;
      s3_access_key_id?: string;
      s3_secret_access_key?: string;
    }) => Promise<void>;
    onCancel?: () => void;
  }

  const { config, saving, onSave, onCancel }: Props = $props();

  let enabled = $state(false);
  let endpoint = $state('');
  let region = $state('us-east-1');
  let bucket = $state('');
  let pathPrefix = $state('');
  let accessKeyId = $state('');
  let secretAccessKey = $state('');

  $effect(() => {
    enabled = config?.enabled ?? false;
    endpoint = config?.s3_endpoint ?? '';
    region = config?.s3_region ?? 'us-east-1';
    bucket = config?.s3_bucket ?? '';
    pathPrefix = config?.s3_path_prefix ?? '';
  });

  const isEditing = $derived(!!config);

  async function handleSubmit() {
    await onSave({
      enabled,
      s3_endpoint: endpoint,
      s3_region: region,
      s3_bucket: bucket,
      s3_path_prefix: pathPrefix || undefined,
      s3_access_key_id: accessKeyId || undefined,
      s3_secret_access_key: secretAccessKey || undefined,
    });
  }
</script>

<form
  onsubmit={(e) => {
    e.preventDefault();
    handleSubmit();
  }}
  class="space-y-6"
>
  <h3 class="font-semibold flex items-center gap-2">
    <ShieldCheck class="w-4 h-4" />
    {t(m.s3_backup_status_label)}
  </h3>
  <div class="form-control">
    <label class="label cursor-pointer justify-start gap-3">
      <input
        type="checkbox"
        bind:checked={enabled}
        class="toggle toggle-primary"
        disabled={saving}
      />
      <span class="label-text font-medium">{t(m.s3_backup_enable_label)}</span>
    </label>
    <span class="label-text-alt opacity-70 mt-1">
      {t(m.s3_backup_enable_hint)}
    </span>
  </div>

  <div class="divider"></div>

  <div class="space-y-4">
    <h3 class="font-semibold flex items-center gap-2">
      <Database class="w-4 h-4" />
      {t(m.s3_backup_s3_config)}
    </h3>

    <div class="form-control">
      <label for="endpoint" class="label">
        <span class="label-text font-medium flex items-center gap-2">
          <Globe class="w-4 h-4" />
          {t(m.s3_backup_endpoint_label)}
        </span>
      </label>
      <input
        id="endpoint"
        type="url"
        class="input input-bordered w-full"
        placeholder={t(m.s3_backup_endpoint_placeholder)}
        bind:value={endpoint}
        disabled={saving}
        required
      />
      <span class="label-text-alt opacity-70 mt-1">
        {t(m.s3_backup_endpoint_hint)}
      </span>
    </div>

    <div class="form-control">
      <label for="region" class="label">
        <span class="label-text font-medium">{t(m.s3_backup_region)}</span>
      </label>
      <input
        id="region"
        type="text"
        class="input input-bordered w-full"
        placeholder="us-east-1"
        bind:value={region}
        disabled={saving}
        required
      />
      <span class="label-text-alt opacity-70 mt-1">AWS region (e.g., us-east-1, eu-west-1)</span>
    </div>

    <div class="form-control">
      <label for="bucket" class="label">
        <span class="label-text font-medium flex items-center gap-2">
          <HardDrive class="w-4 h-4" />
          {t(m.s3_backup_bucket)}
        </span>
      </label>
      <input
        id="bucket"
        type="text"
        class="input input-bordered w-full"
        placeholder="my-backup-bucket"
        bind:value={bucket}
        disabled={saving}
        required
      />
      <span class="label-text-alt opacity-70 mt-1">S3 bucket name for backup storage</span>
    </div>

    <div class="form-control">
      <label for="pathPrefix" class="label">
        <span class="label-text font-medium flex items-center gap-2">
          <FolderTree class="w-4 h-4" />
          Path Prefix (Optional)
        </span>
      </label>
      <input
        id="pathPrefix"
        type="text"
        class="input input-bordered w-full"
        placeholder="pixflare-backups/"
        bind:value={pathPrefix}
        disabled={saving}
      />
      <span class="label-text-alt opacity-70 mt-1">
        Optional prefix for all backup files (e.g., "backups/" or "cdn/images/")
      </span>
    </div>
  </div>

  <div class="divider"></div>

  <div class="space-y-4">
    <h3 class="font-semibold flex items-center gap-2">
      <KeyRound class="w-4 h-4" />
      S3 Credentials
    </h3>

    {#if isEditing}
      <div class="alert alert-soft alert-info">
        <span class="text-sm">
          Credentials are encrypted and stored securely. Leave fields empty to keep existing
          credentials.
        </span>
      </div>
    {/if}

    <div class="form-control">
      <label for="accessKeyId" class="label">
        <span class="label-text font-medium">Access Key ID</span>
      </label>
      <input
        id="accessKeyId"
        type="text"
        class="input input-bordered w-full font-mono text-sm"
        placeholder={isEditing ? '(unchanged)' : 'AKIA...'}
        bind:value={accessKeyId}
        disabled={saving}
        required={!isEditing}
        autocomplete="off"
      />
    </div>

    <div class="form-control">
      <label for="secretAccessKey" class="label">
        <span class="label-text font-medium">Secret Access Key</span>
      </label>
      <input
        id="secretAccessKey"
        type="password"
        class="input input-bordered w-full font-mono text-sm"
        placeholder={isEditing ? '(unchanged)' : 'Your secret key'}
        bind:value={secretAccessKey}
        disabled={saving}
        required={!isEditing}
        autocomplete="new-password"
      />
    </div>
  </div>

  <div class="flex gap-2 justify-end">
    {#if onCancel}
      <button type="button" class="btn" onclick={onCancel} disabled={saving}
        >{t(m.common_cancel)}</button
      >
    {/if}
    <button type="submit" class="btn btn-primary" disabled={saving}>
      {saving ? 'Saving...' : isEditing ? 'Update Configuration' : 'Save Configuration'}
    </button>
  </div>
</form>
