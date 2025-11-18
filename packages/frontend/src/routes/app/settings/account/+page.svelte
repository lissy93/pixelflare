<script lang="ts">
  import { onMount } from 'svelte';
  import { Trash2, AlertTriangle, LogOut } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import SettingsPageHeader from '$lib/components/settings/SettingsPageHeader.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
  import { getUserInfo, type UserInfo } from '$lib/api/client';
  import { tooltip } from '$lib/actions/tooltip';

  let userInfo: UserInfo | null = $state(null);
  let loading = $state(true);

  onMount(async () => {
    userInfo = await getUserInfo();
    loading = false;

    // Log all user info to console for debugging
    console.log('User authentication info:', userInfo);

    // Debug: Decode JWT to see raw claims
    try {
      const match = document.cookie.match(/CF_Authorization=([^;]+)/);
      if (match) {
        const jwt = match[1];
        const parts = jwt.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
          console.log('Raw JWT claims:', payload);
        }
      }
    } catch (error) {
      console.error('Failed to decode JWT:', error);
    }
  });

  function handleLogout() {
    // Clear the Cloudflare Access JWT cookie
    document.cookie = 'CF_Authorization=; path=/; domain=.pixelflare.cc; expires=Thu, 01 Jan 1970 00:00:00 UTC; secure; samesite=strict';

    // Redirect to Cloudflare Access logout endpoint
    // This ensures the user is fully logged out from Cloudflare Access
    window.location.href = 'https://as93.cloudflareaccess.com/cdn-cgi/access/logout';
  }

  // Computed values
  const authProvider = $derived.by(() => {
    if (!userInfo) return 'Unknown';
    if (userInfo.authMode === 'cloudflare-access') {
      return userInfo.provider || 'OAuth Provider';
    }
    if (userInfo.authMode === 'no-auth') {
      return 'No Authentication';
    }
    if (userInfo.authMode === 'mock') {
      return 'Mock Authentication';
    }
    return 'Unknown';
  });

  const authDescription = $derived.by(() => {
    if (!userInfo) return '';
    if (userInfo.authMode === 'cloudflare-access') {
      if (userInfo.provider) {
        return `Secured with Cloudflare Access using ${userInfo.provider} for identity verification`;
      }
      return 'Secured with Cloudflare Access using OAuth for identity verification';
    }
    if (userInfo.authMode === 'no-auth') {
      return 'Authentication is disabled. All requests use a default user account. Not recommended for production.';
    }
    if (userInfo.authMode === 'mock') {
      return 'Using mock authentication for testing purposes. Not for production use.';
    }
    return '';
  });

  const isAuthConfigured = $derived.by(() => userInfo?.authMode === 'cloudflare-access');
</script>

<svelte:head>
  <title>Account - Settings - PixelFlare CDN</title>
</svelte:head>

<div class="space-y-6">
  <SettingsPageHeader
    title="Account"
    description="Manage your account settings and authentication"
  />

  <!-- Authentication Method -->
  <SettingsCard title="Authentication Method" description="How you sign in to PixelFlare">
    {#if loading}
      <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
        <span class="loading loading-spinner"></span>
        <span>Loading authentication information...</span>
      </div>
    {:else if userInfo}
      <div class="mt-4">
        <div class="flex items-center gap-3 p-4 bg-base-300 rounded-lg">
          <div class="flex-1">
            <div class="font-medium text-lg">{authProvider}</div>
            <div class="text-sm opacity-70 mt-1">{authDescription}</div>
          </div>
          <div
            class="badge"
            class:badge-success={isAuthConfigured}
            class:badge-warning={userInfo.authMode === 'no-auth' || userInfo.authMode === 'mock'}
          >
            {isAuthConfigured ? 'Secured' : 'Unsecured'}
          </div>
        </div>
      </div>

      <!-- User Profile Info -->
      {#if userInfo.email || userInfo.owner}
        <div class="mt-4 space-y-3">
          {#if userInfo.email}
            <div>
              <label for="user-email" class="label">
                <span class="label-text font-medium">Email</span>
              </label>
              <input
                id="user-email"
                type="text"
                value={userInfo.email}
                class="input w-full font-mono focus:!outline-none"
                readonly
              />
            </div>
          {/if}

          <div>
            <label for="user-owner-id" class="label">
              <span class="label-text font-medium">Owner ID</span>
            </label>
            <input
              id="user-owner-id"
              type="text"
              value={userInfo.owner}
              class="input input-bordered w-full font-mono focus:!outline-none"
              readonly
            />
            <div class="label">
              <span class="label-text-alt opacity-70">
                This is your unique identifier used for API access and resource ownership
              </span>
            </div>
          </div>
        </div>
      {/if}

      {#if isAuthConfigured}
        <!-- Logout Button -->
        <div class="mt-4">
          <button class="btn btn-soft btn-primary btn-sm flex mx-auto" onclick={handleLogout} use:tooltip={"Sign out of your account and return to the login page"}>
            <LogOut class="w-4 h-4" />
            Log Out
          </button>
        </div>
      {/if}

      <div class="mt-4 alert alert-info">
        <div class="flex flex-col gap-2">
          {#if isAuthConfigured}
            <p class="font-medium">
              Authentication is managed through Cloudflare Access configuration
            </p>
            <p class="text-sm opacity-90">
              To add or change authentication providers (Google, Microsoft, etc.), update your
              Cloudflare Zero Trust settings and Terraform configuration.
            </p>
          {:else}
            <p class="font-medium">⚠️ Authentication is currently disabled</p>
            <p class="text-sm opacity-90">
              To secure your deployment, configure Cloudflare Access in your Terraform variables
              and set the <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded"
                >CF_ACCESS_AUD</code
              > environment variable.
            </p>
          {/if}
        </div>
      </div>
    {/if}
  </SettingsCard>

  <!-- Danger Zone -->
  <div class="card bg-base-200 border-2 border-error/20">
    <div class="card-body">
      <h3 class="card-title text-lg text-error">
        <AlertTriangle class="w-5 h-5" />
        Danger Zone
      </h3>
      <p class="text-sm text-base-content/70">Irreversible and destructive actions</p>

      <div class="divider"></div>

      <div>
        <h4 class="font-medium mb-2">Delete Account</h4>
        <p class="text-sm opacity-70 mb-4">
          Permanently delete your account and all associated data. This action cannot be undone.
        </p>

        <button class="btn btn-error btn-outline" disabled>
          <Trash2 class="w-4 h-4" />
          Delete Account
        </button>

        <ComingSoonAlert
          type="warning"
          message="Account deletion must be performed by your administrator. Contact them for assistance."
        />
      </div>
    </div>
  </div>
</div>
