<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Trash2, AlertTriangle, LogOut } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
  import { getUserInfo, type UserInfo } from '$lib/api/client';
  import { authStore } from '$lib/stores/auth.svelte';
  import { tooltip } from '$lib/actions/tooltip';

  let userInfo: UserInfo | null = $state(null);
  let loading = $state(true);
  let loggingOut = $state(false);

  onMount(async () => {
    userInfo = await getUserInfo();
    loading = false;
  });

  async function handleLogout() {
    loggingOut = true;
    try {
      await authStore.logout();
    } catch (error) {
      console.error('Logout failed:', error);
      loggingOut = false;
    }
  }

  // Helper function to generate Gravatar URL
  function getGravatarUrl(email: string | undefined): string {
    if (!email) return '';
    const hash = crypto.subtle
      ? ''
      : btoa(email.toLowerCase().trim()).replace(/=/g, '').toLowerCase();
    return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=200`;
  }

  // Computed values
  const profileImage = $derived.by(() => {
    if (!userInfo) return null;
    // Use provided image first
    if (userInfo.image) return userInfo.image;
    // Fallback to Gravatar
    if (userInfo.email) return getGravatarUrl(userInfo.email);
    return null;
  });

  const displayName = $derived.by(() => {
    if (!userInfo) return null;
    return userInfo.name || userInfo.email?.split('@')[0] || userInfo.owner;
  });

  const authProvider = $derived.by(() => {
    if (!userInfo) return 'Unknown';
    if (userInfo.authMode === 'cloudflare-access') {
      return userInfo.provider ? `OAuth via ${userInfo.provider}` : 'OAuth Provider';
    }
    if (userInfo.authMode === 'authjs') {
      return userInfo.provider ? `OAuth via ${userInfo.provider}` : 'OAuth';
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
    if (userInfo.authMode === 'authjs') {
      return 'Secured with Auth.js supporting GitHub OAuth authentication';
    }
    if (userInfo.authMode === 'no-auth') {
      return 'Authentication is disabled. All requests use a default user account. Not recommended for production.';
    }
    if (userInfo.authMode === 'mock') {
      return 'Using mock authentication for testing purposes. Not for production use.';
    }
    return '';
  });

  const isAuthConfigured = $derived.by(
    () => userInfo?.authMode === 'cloudflare-access' || userInfo?.authMode === 'authjs'
  );
</script>

<PageMeta route="settings-account" />

<div class="space-y-6">
  <!-- Authentication Method -->
  <SettingsCard title="Authentication Method" description="How you sign in to Pixelflare">
    {#if loading}
      <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
        <span class="loading loading-spinner"></span>
        <span>Loading authentication information...</span>
      </div>
    {:else if userInfo}
      <div class="mt-4">
        <div class="flex items-center gap-4 p-4 bg-base-300 rounded-lg">
          <!-- Profile Picture -->
          {#if profileImage}
            <div class="avatar">
              <div
                class="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2"
              >
                <img src={profileImage} alt={displayName || 'User avatar'} />
              </div>
            </div>
          {/if}

          <div class="flex-1">
            <!-- Display Name -->
            {#if displayName}
              <div class="font-semibold text-lg">{displayName}</div>
            {/if}

            <!-- Auth Provider -->
            <div class="font-medium text-base opacity-90">{authProvider}</div>

            <!-- Auth Description -->
            <div class="text-sm opacity-70 mt-1">{authDescription}</div>
          </div>

          <div
            class="badge badge-lg"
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
            <div class="label max-w-full">
              <span class="truncate label-text-alt opacity-70">
                Your unique identifier for CDN URLs
              </span>
            </div>
          </div>
        </div>
      {/if}

      {#if isAuthConfigured}
        <!-- Logout Button -->
        <div class="mt-4">
          <button
            class="btn btn-soft btn-primary btn-sm flex mx-auto"
            onclick={handleLogout}
            disabled={loggingOut}
            use:tooltip={'Sign out of your account and return to the login page'}
          >
            {#if loggingOut}
              <span class="loading loading-spinner loading-xs"></span>
            {:else}
              <LogOut class="w-4 h-4" />
            {/if}
            Log Out
          </button>
        </div>
      {/if}

      <div class="mt-4 alert alert-info">
        <div class="flex flex-col gap-2">
          {#if isAuthConfigured}
            {#if userInfo?.authMode === 'authjs'}
              <p class="font-medium">Authentication is managed through Auth.js</p>
              <p class="text-sm opacity-90">
                Using Auth.js with support for GitHub OAuth authentication. Configure providers via
                environment variables (<code class="text-xs bg-base-300/10 px-1 py-0.5 rounded"
                  >GITHUB_OAUTH_CLIENT_ID</code
                >,
                <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded"
                  >GITHUB_OAUTH_CLIENT_SECRET</code
                >).
              </p>
            {:else}
              <p class="font-medium">
                Authentication is managed through Cloudflare Access configuration
              </p>
              <p class="text-sm opacity-90">
                To add or change authentication providers (Google, Microsoft, etc.), update your
                Cloudflare Zero Trust settings and Terraform configuration.
              </p>
            {/if}
          {:else}
            <p class="font-medium">⚠️ Authentication is currently disabled</p>
            <p class="text-sm opacity-90">
              To secure your deployment, set <code
                class="text-xs bg-base-300/10 px-1 py-0.5 rounded">AUTH_MODE</code
              >
              to either <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded">cloudflare</code>
              or
              <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded">authjs</code> and configure the
              required environment variables.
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
