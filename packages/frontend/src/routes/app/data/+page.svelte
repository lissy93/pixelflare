<script lang="ts">
  import APIKeysIntro from '$lib/components/data-sync/api-keys/APIKeysIntro.svelte';
  import {
    BookText,
    DatabaseBackup,
    GlobeLock,
    KeyRound,
    Infinity as InfinityIcon,
  } from 'lucide-svelte';
  import { API_BASE_URL } from '$lib/api/config';

  const fullApiBaseUrl = API_BASE_URL.startsWith('http')
    ? API_BASE_URL
    : `${window.location.origin}/${API_BASE_URL}`;
</script>

<svelte:head>
  <title>API Keys - PixelFlare CDN</title>
</svelte:head>

<div class="mb-6">
  <div>
    <h1 class="text-3xl font-bold">Data</h1>
    <p class="text-base-content/60 mt-1">Configure how you access, manage and backup your data</p>
  </div>
</div>

<div class="space-y-4">
  <!-- API key intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-xl font-semibold">API</h2>
        <div class="flex gap-2">
          <a
            class="btn btn-secondary btn-sm"
            href="{fullApiBaseUrl}/v1/docs"
            target="_blank"
            rel="noopener noreferrer"
          >
            <BookText class="w-3 h-3" />
            API Docs
          </a>
          <a href="/app/settings/api-keys">
            <button type="button" class="btn btn-primary btn-sm">
              <KeyRound class="w-3 h-3" />
              Manage Keys
            </button>
          </a>
        </div>
      </div>
      <APIKeysIntro baseUrl={fullApiBaseUrl} standalone={true} />
    </div>
  </div>

  <!-- Backup and sync intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-xl font-semibold">Backup & Sync</h2>
        <div class="flex gap-2">
          <a href="/app/settings/api-keys">
            <button type="button" class="btn btn-primary btn-sm">
              <DatabaseBackup class="w-3 h-3" />
              Configure Backups
            </button>
          </a>
        </div>
      </div>
      <p>
        Pixelflare supports automated off-site backups of your images to any S3-compatible storage
        provider.
      </p>
      <!-- TODO: Put status summary and info here. -->
    </div>
  </div>

  <!-- Custom domain intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-xl font-semibold">Custom CDN Domain</h2>
        <div class="flex gap-2">
          <a href="/app/settings/custom-domain">
            <button type="button" class="btn btn-sm btn-primary">
              <GlobeLock class="w-3 h-3" />
              Setup Domain
            </button>
          </a>
        </div>
      </div>
      <p>
        Pixelflare allows you to use your own custom domain for your image CDN requests.<br />
        Enabling improved performance, BYO SSL, and improved branding. This al make switching to/from
        any other CDN, or a self-hosted instance seamless, without the need to change any URLs.
      </p>
      <!-- TODO: Put status summary and info here. -->
    </div>
  </div>

  <!-- Usage and limits intro/summary -->
  <div class="card bg-base-200">
    <div class="card-body">
      <div class="flex items-center justify-between flex-col sm:flex-row gap-4 mb-0">
        <h2 class="text-xl font-semibold">Manage Usage</h2>
        <div class="flex gap-2">
          <a href="/app/settings/usage">
            <button type="button" class="btn btn-sm btn-primary">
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
      <!-- TODO: Put status summary and info here. -->
    </div>
  </div>
</div>
