<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import DataCard from '$lib/components/data/DataCard.svelte';
  import StatusAlert from '$lib/components/data/StatusAlert.svelte';
  import APIKeysIntro from '$lib/components/data-sync/api-keys/APIKeysIntro.svelte';
  import {
    Info,
    DatabaseBackup,
    GlobeLock,
    KeyRound,
    ChartLine,
    Settings,
    FileClock,
    Lock,
    Shredder,
  } from '@lucide/svelte';
  import { API_BASE_URL } from '$lib/api/config';
  import {
    listApiKeys,
    getBackupConfig,
    getUserUsageStats,
    getUsageLimits,
    getCustomDomain,
    getEncryptionStatus,
    getAuditLogStats,
    checkAuditLogStatus,
    listImages,
  } from '$lib/api/client';
  import type {
    BackupConfigResource,
    UsageStatsResource,
    UsageLimitInfo,
    CustomDomainResource,
    EncryptionStatusResponse,
    AuditLogStats,
  } from '$shared/types';
  import { formatBytes } from '$lib/utils/format';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let fullApiBaseUrl = $state<string>(API_BASE_URL);

  let apiKeysCount = $state<number | undefined>();
  let backupConfig = $state<BackupConfigResource | undefined>();
  let customDomain = $state<CustomDomainResource | undefined>();
  let encryptionStatus = $state<EncryptionStatusResponse | undefined>();
  let usageStats = $state<UsageStatsResource | undefined>();
  let usageLimitInfo = $state<UsageLimitInfo | undefined>();
  let auditLogStats = $state<AuditLogStats | undefined>();
  let auditLogEnabled = $state<boolean | undefined>();
  let softDeletedCount = $state<number | undefined>();
  let encryptionDescExpanded = $state(false);

  const loadingStates = $state({
    apiKeys: true,
    backup: true,
    customDomain: true,
    encryption: true,
    usage: true,
    auditLog: true,
    softDeleted: true,
  });

  onMount(async () => {
    fullApiBaseUrl = API_BASE_URL.startsWith('http')
      ? API_BASE_URL
      : `${window.location.origin}${API_BASE_URL}`;

    await Promise.allSettled([
      loadApiKeys(),
      loadBackupData(),
      loadCustomDomain(),
      loadEncryptionStatus(),
      loadUsageStats(),
      loadAuditLogData(),
      loadSoftDeletedCount(),
    ]);
  });

  async function loadApiKeys() {
    try {
      const response = await listApiKeys();
      apiKeysCount = response.data.filter((k) => !k.revoked_at).length;
    } catch (error) {
      handleError(error, { operation: 'Load API keys', component: 'DataPage' });
    } finally {
      loadingStates.apiKeys = false;
    }
  }

  async function loadBackupData() {
    try {
      backupConfig = await getBackupConfig();
    } catch (error) {
      handleError(error, { operation: 'Load backup config', component: 'DataPage' });
    } finally {
      loadingStates.backup = false;
    }
  }

  async function loadCustomDomain() {
    try {
      customDomain = await getCustomDomain();
    } catch (error) {
      handleError(error, { operation: 'Load custom domain', component: 'DataPage' });
    } finally {
      loadingStates.customDomain = false;
    }
  }

  async function loadEncryptionStatus() {
    try {
      encryptionStatus = await getEncryptionStatus();
    } catch (error) {
      handleError(error, { operation: 'Load encryption status', component: 'DataPage' });
    } finally {
      loadingStates.encryption = false;
    }
  }

  async function loadUsageStats() {
    try {
      const [stats, limits] = await Promise.all([getUserUsageStats(30, 0, []), getUsageLimits()]);
      usageStats = stats;
      usageLimitInfo = limits;
    } catch (error) {
      handleError(error, { operation: 'Load usage stats', component: 'DataPage' });
    } finally {
      loadingStates.usage = false;
    }
  }

  async function loadAuditLogData() {
    try {
      const [stats, status] = await Promise.all([getAuditLogStats(30), checkAuditLogStatus()]);
      auditLogStats = stats;
      auditLogEnabled = status.enabled;
    } catch (error) {
      handleError(error, { operation: 'Load audit log data', component: 'DataPage' });
    } finally {
      loadingStates.auditLog = false;
    }
  }

  async function loadSoftDeletedCount() {
    try {
      const response = await listImages({ include_deleted: true, limit: 200 });
      softDeletedCount = response.data.filter((img) => img.status.deleted_at !== null).length;
    } catch (error) {
      handleError(error, { operation: 'Load soft-deleted count', component: 'DataPage' });
    } finally {
      loadingStates.softDeleted = false;
    }
  }

  function formatNumber(num: number): string {
    return num.toLocaleString();
  }
</script>

<PageMeta route="data" />

<div class="mb-6">
  <div>
    <h1 class="text-3xl font-bold">Data</h1>
    <p class="text-base-content/60 mt-1">
      With Pixelflare, you're in complete control of your data
    </p>
  </div>
</div>

<div class="grid max-w-6xl mx-auto grid-cols-1 gap-4 lg:grid-cols-2">
  <!-- API -->
  <DataCard title="API" icon={KeyRound} loading={loadingStates.apiKeys}>
    {#snippet actions()}
      <a
        class="btn btn-sm btn-primary btn-soft"
        href="{fullApiBaseUrl}/v1/docs"
        target="_blank"
        rel="noopener noreferrer"
      >
        <Info class="size-5" />
      </a>
      <a href="/app/settings/api-keys">
        <button type="button" class="btn btn-sm btn-primary"> {t(m.settings_manageKeys)} </button>
      </a>
    {/snippet}

    {#snippet description()}
      <APIKeysIntro baseUrl={fullApiBaseUrl} standalone={true} />
    {/snippet}

    {#snippet status()}
      {#if apiKeysCount !== undefined && apiKeysCount > 0}
        <StatusAlert
          type="success"
          message="API access is enabled, you currently have {apiKeysCount} active key{apiKeysCount ===
          1
            ? ''
            : 's'}"
        />
      {:else}
        <StatusAlert type="info" message="No API keys configured yet" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Custom Domain -->
  <DataCard
    title={t(m.settings_customCdnDomain)}
    icon={GlobeLock}
    loading={loadingStates.customDomain}
  >
    {#snippet actions()}
      <a
        href="https://pixelflare.cc/docs/deploy/config/custom-domains"
        class="btn btn-sm btn-primary btn-soft"
        target="_blank"
        rel="noopener noreferrer"
        title={t(m.settings_customDomainDocs)}
      >
        <Info class="size-4" />
      </a>
      <a href="/app/settings/custom-domain">
        <button type="button" class="btn btn-sm btn-primary">
          {loadingStates.customDomain || !customDomain ? 'Setup Domain' : 'Manage Domain'}
        </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>{t(m.settings_customDomainDescription)}</p>
      <p class="mt-1">
        Using your own domain can help with increasing performance, BYO SSL, and improved branding.
        This also makes switching to/from any other CDN, or a self-hosted instance seamless, without
        the need to change any URLs.
      </p>
    {/snippet}

    {#snippet status()}
      {#if customDomain}
        {@const statusType =
          customDomain.status === 'active'
            ? 'success'
            : customDomain.status === 'pending'
              ? 'warning'
              : 'error'}
        {@const statusText =
          customDomain.status === 'active'
            ? 'Active'
            : customDomain.status === 'pending'
              ? 'Pending verification'
              : customDomain.status === 'error'
                ? 'Verification failed'
                : customDomain.status}
        <StatusAlert
          type={statusType}
          message="Custom domain configured: <span class='font-mono font-semibold'>{customDomain.hostname}</span> ({statusText})"
        />
      {:else}
        <StatusAlert type="info" message="No custom domains configured yet" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Backup & Sync -->
  <DataCard title={t(m.settings_backupSync)} icon={DatabaseBackup} loading={loadingStates.backup}>
    {#snippet actions()}
      <a href="/app/settings/s3-backup">
        <button type="button" class="btn btn-sm btn-primary">
          {loadingStates.backup || !backupConfig?.enabled ? 'Setup Backups' : 'Manage Backups'}
        </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>
        Pixelflare supports automated off-site backups of your images to any S3-compatible storage
        provider.
      </p>
    {/snippet}

    {#snippet status()}
      {#if backupConfig?.enabled}
        {@const fullPath = `${backupConfig.s3_endpoint}/${backupConfig.s3_bucket}${backupConfig.s3_path_prefix ? `/${backupConfig.s3_path_prefix}` : ''}`}
        <StatusAlert
          type="success"
          message="Backups are enabled, and your images are being mirrored to {fullPath}"
        />
      {:else}
        <StatusAlert type="info" message="No remote backup destinations configured yet" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Encryption -->
  <DataCard title={t(m.settings_imageEncryption)} icon={Lock} loading={loadingStates.encryption}>
    {#snippet actions()}
      <a
        href="https://pixelflare.cc/docs/develop/encryption"
        class="btn btn-sm btn-primary btn-soft"
        target="_blank"
        rel="noopener noreferrer"
        title={t(m.settings_encryptionDocs)}
      >
        <Info class="size-4" />
      </a>
      <a href="/app/settings/encryption">
        <button type="button" class="btn btn-sm btn-primary">
          {loadingStates.encryption || !encryptionStatus?.enabled
            ? 'Setup Encryption'
            : 'Manage Encryption'}
        </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p class={encryptionDescExpanded ? '' : 'line-clamp-2'}>
        Pixelflare supports AES-256-GCM encryption at rest for images. When enabled during upload,
        images are encrypted with a per-image Data Encryption Key (DEK), which is itself encrypted
        with your account's Tenant Master Key (TMK). To access encrypted images, time-limited
        HMAC-signed access tokens are generated on-demand, allowing temporary authenticated access
        without exposing the underlying encryption keys.
      </p>
      <button
        type="button"
        class="text-sm font-bold opacity-80 hover:underline -mt-2 text-right"
        onclick={() => (encryptionDescExpanded = !encryptionDescExpanded)}
      >
        {encryptionDescExpanded ? 'Less' : 'keep reading..'}
      </button>
    {/snippet}

    {#snippet status()}
      {#if encryptionStatus?.enabled}
        <StatusAlert
          type="success"
          message="Encryption is enabled with TMK version {encryptionStatus.tmk_version}. You currently have {formatNumber(
            encryptionStatus.encrypted_count
          )} encrypted image{encryptionStatus.encrypted_count === 1 ? '' : 's'}."
        />
      {:else}
        <StatusAlert type="info" message="Encryption is not yet enabled for your account" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Usage -->
  <DataCard title={t(m.settings_manageUsage)} icon={ChartLine} loading={loadingStates.usage}>
    {#snippet actions()}
      <a href="/app/settings/usage">
        <button type="button" class="btn btn-sm btn-primary"> {t(m.settings_viewUsage)} </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>
        View and manage your current storage and bandwidth usage, as well increase any limits
        applied to your account.
      </p>
    {/snippet}

    {#snippet status()}
      {#if usageStats && usageLimitInfo?.enabled}
        {@const percentage = usageLimitInfo.percentage}
        {@const alertType = percentage >= 95 ? 'error' : percentage >= 80 ? 'warning' : 'success'}
        <StatusAlert
          type={alertType}
          message="Currently using {formatBytes(
            usageStats.storage.total_bytes
          )} of storage across {formatNumber(
            usageLimitInfo.current
          )} image{usageLimitInfo.current === 1 ? '' : 's'}{usageLimitInfo.limit
            ? ` (${percentage.toFixed(1)}% of ${usageLimitInfo.plan} plan limit)`
            : ''}"
        />
      {:else if usageStats}
        <StatusAlert
          type="success"
          message="Currently using {formatBytes(
            usageStats.storage.total_bytes
          )} of storage across {formatNumber(usageStats.storage.total_images)} image{usageStats
            .storage.total_images === 1
            ? ''
            : 's'}"
        />
      {:else}
        <StatusAlert type="info" message="Usage statistics unavailable" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Audit Log -->
  <DataCard title={t(m.settings_auditLog)} icon={FileClock} loading={loadingStates.auditLog}>
    {#snippet actions()}
      <a href="/app/settings/audit-log">
        <button type="button" class="btn btn-sm btn-primary"> {t(m.settings_viewAuditLog)} </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>
        For compliance purposes, you can export a log of all actions performed on your account,
        including image uploads, modifications, deletions, and settings changes.
      </p>
    {/snippet}

    {#snippet status()}
      {#if auditLogEnabled && auditLogStats}
        <StatusAlert
          type="success"
          message="Audit log enabled, {formatNumber(
            auditLogStats.total_entries
          )} event{auditLogStats.total_entries === 1 ? '' : 's'} in past 30 days"
        />
      {:else if auditLogEnabled === false}
        <StatusAlert type="info" message="Audit log not yet enabled" />
      {:else}
        <StatusAlert type="info" message="Audit log status unavailable" />
      {/if}
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- User Data -->
  <DataCard title={t(m.settings_userData)} icon={Settings}>
    {#snippet actions()}
      <a href="/app/settings">
        <button type="button" class="btn btn-sm btn-primary">
          {t(m.settings_manageSettings)}
        </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>
        In the settings area, you can manage all aspects of your data, account and app preferences.
      </p>
      <ul class="list-disc list-inside space-y-1">
        <li>
          <a class="text-primary hover:underline" href="/app/settings/account">Account</a> - Manage your
          email, password, and login methods
        </li>
        <li>
          <a class="text-primary hover:underline" href="/app/settings/appearance">Appearance</a> - Choose
          theme, language and accessibility options
        </li>
        <li>
          <a class="text-primary hover:underline" href="/app/settings/embed-settings">
            {t(m.settings_imageView)}
          </a> - Configure image embed and display settings
        </li>
        <li>
          <a class="text-primary hover:underline" href="/app/settings/upload-settings">
            {t(m.settings_uploadConfig)}
          </a> - Specify default upload parameters
        </li>
      </ul>
    {/snippet}
  </DataCard>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Deletion Tools -->
  <DataCard title={t(m.settings_deletionTools)} icon={Shredder} loading={loadingStates.softDeleted}>
    {#snippet actions()}
      <a href="/app/settings/deletion-tools">
        <button type="button" class="btn btn-sm btn-primary"> {t(m.common_deletionTools)} </button>
      </a>
    {/snippet}

    {#snippet description()}
      <p>
        Pixelflare provides data removal tools, to help you manage your data in accordance with
        privacy regulations. Deleted content is retained for a configurable period before permanent
        eradication. You can view pending removals in the <a href="/app/recycle-bin">
          recycle bin
        </a>, to restore or permanently erase them immediately. We will never delete any data
        without your consent.
      </p>
    {/snippet}

    {#snippet status()}
      {#if softDeletedCount !== undefined}
        {#if softDeletedCount === 0}
          <StatusAlert type="success" message="Recycle bin active, zero images pending deletion" />
        {:else}
          <StatusAlert
            type="info"
            message="Recycle bin active, {formatNumber(softDeletedCount)} image{softDeletedCount ===
            1
              ? ''
              : 's'} pending deletion"
          />
        {/if}
      {:else}
        <StatusAlert type="info" message="Recycle bin status unavailable" />
      {/if}
    {/snippet}
  </DataCard>
</div>
