<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import APIKeysIntro from '$lib/components/data-sync/api-keys/APIKeysIntro.svelte';
  import {
    BookText,
    DatabaseBackup,
    GlobeLock,
    KeyRound,
    Infinity as InfinityIcon,
    Check,
    Info,
    Settings,
    FileClock,
    Trash,
  } from 'lucide-svelte';
  import { API_BASE_URL } from '$lib/api/config';
  import {
    listApiKeys,
    getBackupConfig,
    getUserUsageStats,
    getUsageLimits,
    getCustomDomain,
  } from '$lib/api/client';
  import type {
    BackupConfigResource,
    UsageStatsResource,
    UsageLimitInfo,
    CustomDomainResource,
  } from '$shared/types';
  import { formatBytes } from '$lib/utils/format';

  let fullApiBaseUrl = $state<string>(API_BASE_URL);

  let apiKeysCount = $state<number | undefined>();
  let backupConfig = $state<BackupConfigResource | undefined>();
  let customDomain = $state<CustomDomainResource | undefined>();
  let usageStats = $state<UsageStatsResource | undefined>();
  let usageLimitInfo = $state<UsageLimitInfo | undefined>();
  let loading = $state(true);

  onMount(async () => {
    await Promise.allSettled([
      loadApiKeys(),
      loadBackupData(),
      loadCustomDomain(),
      loadUsageStats(),
    ]);
    loading = false;
    fullApiBaseUrl = API_BASE_URL.startsWith('http')
      ? API_BASE_URL
      : `${window.location.origin}${API_BASE_URL}`;
  });

  async function loadApiKeys() {
    try {
      const response = await listApiKeys();
      apiKeysCount = response.data.filter((k) => !k.revoked_at).length;
    } catch {
      // Show not configured state
    }
  }

  async function loadBackupData() {
    try {
      backupConfig = await getBackupConfig();
    } catch {
      // Show not configured state
    }
  }

  async function loadCustomDomain() {
    try {
      customDomain = await getCustomDomain();
    } catch {
      // Show not configured state
    }
  }

  async function loadUsageStats() {
    try {
      const [stats, limits] = await Promise.all([getUserUsageStats(30), getUsageLimits()]);
      usageStats = stats;
      usageLimitInfo = limits;
    } catch {
      // Show unavailable state
    }
  }

  // Format number with commas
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

<!-- <div class="alert alert-warning alert-soft mb-4">
  <div>
    These features are intended for advanced users. For further information, please refer to the
    <a href="https://pixelflare.cc/docs" target="_blank" rel="noopener noreferrer" class="underline"
      >documentation</a
    >.
  </div>
</div> -->

<div class="grid max-w-6xl mx-auto grid-cols-1 gap-4 lg:grid-cols-2">
  <!-- API key intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <KeyRound class="w-5 h-5" />
          API
        </h2>
        <div class="flex gap-2">
          <a
            class="btn btn-soft btn-secondary btn-sm"
            href="{fullApiBaseUrl}/v1/docs"
            target="_blank"
            rel="noopener noreferrer"
          >
            <BookText class="w-3 h-3" />
            API Docs
          </a>
          <a href="/app/settings/api-keys">
            <button type="button" class="btn btn-soft btn-primary btn-sm">
              <KeyRound class="w-3 h-3" />
              Manage Keys
            </button>
          </a>
        </div>
      </div>
      <APIKeysIntro baseUrl={fullApiBaseUrl} standalone={true} />
      {#if loading}
        <div class="skeleton h-12 w-full"></div>
      {:else if apiKeysCount !== undefined && apiKeysCount > 0}
        <div class="alert alert-soft alert-success gap-2">
          <Check class="w-5 h-5" />
          API access is enabled, you currently have {apiKeysCount} active key{apiKeysCount === 1
            ? ''
            : 's'}
        </div>
      {:else}
        <div class="alert alert-soft alert-info gap-2">
          <Info class="w-5 h-5" />
          No API keys configured yet
        </div>
      {/if}
    </div>
  </div>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Custom domain intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <GlobeLock class="w-5 h-5" />
          Custom CDN Domain
        </h2>
        <div class="flex gap-2">
          <a href="/app/settings/custom-domain">
            <button type="button" class="btn btn-soft btn-sm btn-primary">
              <GlobeLock class="w-3 h-3" />
              {#if loading || !customDomain}
                Setup Domain
              {:else}
                Manage Domain
              {/if}
            </button>
          </a>
        </div>
      </div>
      <p>Pixelflare allows you to use your own custom domain for your image CDN requests.</p>
      <p class="mt-1">
        Using your own domain can help with increasing performance, BYO SSL, and improved branding.
        This also makes switching to/from any other CDN, or a self-hosted instance seamless, without
        the need to change any URLs.
      </p>
      {#if loading}
        <div class="skeleton h-12 w-full"></div>
      {:else if customDomain}
        {@const statusClass =
          customDomain.status === 'active'
            ? 'alert-success'
            : customDomain.status === 'pending'
              ? 'alert-warning'
              : 'alert-error'}
        {@const StatusIcon = customDomain.status === 'active' ? Check : Info}
        <div class="alert alert-soft {statusClass} gap-2">
          <StatusIcon class="w-5 h-5" />
          <div>
            Custom domain configured: <span class="font-mono font-semibold"
              >{customDomain.hostname}</span
            >
            {#if customDomain.status === 'active'}
              (Active)
            {:else if customDomain.status === 'pending'}
              (Pending verification)
            {:else if customDomain.status === 'error'}
              (Verification failed)
            {:else}
              ({customDomain.status})
            {/if}
          </div>
        </div>
      {:else}
        <div class="alert alert-soft alert-info gap-2">
          <Info class="w-5 h-5" />
          No custom domains configured yet
        </div>
      {/if}
    </div>
  </div>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Backup and sync intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <DatabaseBackup class="w-5 h-5" />
          Backup & Sync
        </h2>
        <div class="flex gap-2">
          <a href="/app/settings/s3-backup">
            <button type="button" class="btn btn-soft btn-primary btn-sm">
              <DatabaseBackup class="w-3 h-3" />
              {#if loading || !backupConfig?.enabled}
                Setup Backups
              {:else if backupConfig?.enabled}
                Manage Backups
              {/if}
            </button>
          </a>
        </div>
      </div>
      <p>
        Pixelflare supports automated off-site backups of your images to any S3-compatible storage
        provider.
      </p>
      {#if loading}
        <div class="skeleton h-12 w-full"></div>
      {:else if backupConfig?.enabled}
        {@const fullPath = `${backupConfig.s3_endpoint}/${backupConfig.s3_bucket}${backupConfig.s3_path_prefix ? `/${backupConfig.s3_path_prefix}` : ''}`}
        <div class="alert alert-soft alert-success gap-2">
          <Check class="w-5 h-5" />
          Backups are enabled, and your images are being mirrored to {fullPath}
        </div>
      {:else}
        <div class="alert alert-soft alert-info gap-2">
          <Info class="w-5 h-5" />
          No remote backup destinations configured yet
        </div>
      {/if}
    </div>
  </div>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Usage and limits intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <InfinityIcon class="w-5 h-5" />
          Manage Usage
        </h2>
        <div class="flex gap-2">
          <a href="/app/settings/usage">
            <button type="button" class="btn btn-soft btn-sm btn-primary">
              <InfinityIcon class="w-3 h-3" />
              View Usage
            </button>
          </a>
        </div>
      </div>
      <p>
        View and manage your current storage and bandwidth usage, as well as any limits applied to
        your account.
      </p>
      {#if loading}
        <div class="skeleton h-12 w-full"></div>
      {:else if usageStats && usageLimitInfo?.enabled}
        {@const percentage = usageLimitInfo.percentage}
        {@const alertType =
          percentage >= 95 ? 'alert-error' : percentage >= 80 ? 'alert-warning' : 'alert-success'}
        {@const IconComponent = percentage >= 95 || percentage >= 80 ? Info : Check}
        <div class="alert alert-soft {alertType} gap-2">
          <IconComponent class="w-5 h-5" />
          <div>
            Currently using {formatBytes(usageStats.storage.total_bytes)} of storage across
            {formatNumber(usageLimitInfo.current)}
            image{usageLimitInfo.current === 1 ? '' : 's'}
            {#if usageLimitInfo.limit}
              ({percentage.toFixed(1)}% of {usageLimitInfo.plan} plan limit)
            {/if}
          </div>
        </div>
      {:else if usageStats}
        <div class="alert alert-soft alert-success gap-2">
          <Check class="w-5 h-5" />
          Currently using {formatBytes(usageStats.storage.total_bytes)} of storage across {usageStats
            .storage.total_images}
          image{usageStats.storage.total_images === 1 ? '' : 's'}
        </div>
      {:else}
        <div class="alert alert-soft alert-info gap-2">
          <Info class="w-5 h-5" />
          Usage statistics unavailable
        </div>
      {/if}
    </div>
  </div>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Usage and limits intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <Settings class="w-5 h-5" />
          User Data
        </h2>
        <div class="flex gap-2">
          <a href="/app/settings">
            <button type="button" class="btn btn-soft btn-sm btn-primary">
              <Settings class="w-3 h-3" />
              Manage Settings
            </button>
          </a>
        </div>
      </div>
      <p>
        Manage your <a href="/app/settings/account" class="text-primary hover:underline">account</a
        >,
        <a href="/app/settings/appearance" class="text-primary hover:underline">app preferences</a>
        and
        <a href="/app/settings/upload-settings" class="text-primary hover:underline"
          >upload config</a
        >
        in the settings page.
      </p>
    </div>
  </div>

  <hr class="block lg:hidden col-span-full my-4 border-base-content opacity-20" />

  <!-- Recycle bin and audit log intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-2xl font-semibold flex gap-2 items-center">
          <FileClock class="w-5 h-5" />
          Audit Log
        </h2>
        <div class="flex gap-2">
          <a href="/app/recycle-bin">
            <button type="button" class="btn btn-soft btn-sm btn-primary">
              <Trash class="w-3 h-3" />
              Recycle Bin
            </button>
          </a>
          <a href="/app/settings/audit-log">
            <button type="button" class="btn btn-soft btn-sm btn-primary">
              <FileClock class="w-3 h-3" />
              View Audit Log
            </button>
          </a>
        </div>
      </div>
      <p>
        For compliance purposes, you can export a log of all actions performed on your account,
        including image uploads, modifications, deletions, and settings changes.
      </p>
      <p class="mt-1">
        Pixelflare also provides data removal tools, to help you manage your data in accordance with
        privacy regulations. Deleted content is retained for a configurable period before permanent
        eradication. You can view pending removals in the
        <a href="/app/recycle-bin" class="text-primary hover:underline">recycle bin</a>, to restore
        or permanently erase them immediately.
      </p>
    </div>
  </div>
</div>
