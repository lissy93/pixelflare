<script lang="ts">
  import { onMount } from 'svelte';
  import PageMeta from '$lib/components/PageMeta.svelte';
  import { Trash2, TriangleAlert, LogOut } from 'lucide-svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import ComingSoonAlert from '$lib/components/settings/ComingSoonAlert.svelte';
  import { getUserInfo, type UserInfo } from '$lib/api/client';
  import { authStore } from '$lib/stores/auth.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { t, m } from '$lib/utils/language';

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
  <SettingsCard
    title={t(m.settings_account_authMethod)}
    description={t(m.settings_account_authMethod_description)}
  >
    {#if loading}
      <div class="mt-4 flex items-center gap-3 p-4 bg-base-300 rounded-lg">
        <span class="loading loading-spinner"></span>
        <span>{t(m.common_loading)}</span>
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
            {isAuthConfigured ? t(m.settings_account_secured) : t(m.settings_account_unsecured)}
          </div>
        </div>
      </div>

      <!-- User Profile Info -->
      {#if userInfo.email || userInfo.owner}
        <div class="mt-4 space-y-3">
          {#if userInfo.email}
            <div>
              <label for="user-email" class="label">
                <span class="label-text font-medium">{t(m.settings_account_email)}</span>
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
              <span class="label-text font-medium">{t(m.settings_account_ownerId)}</span>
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
                {t(m.settings_account_ownerId_description)}
              </span>
            </div>
          </div>
        </div>
      {/if}

      <!-- Logout Button -->
      <div class="mt-4">
        <button
          class="btn btn-soft btn-primary btn-sm flex mx-auto"
          onclick={handleLogout}
          disabled={loggingOut}
          use:tooltip={t(m.nav_signOut)}
        >
          {#if loggingOut}
            <span class="loading loading-spinner loading-xs"></span>
          {:else}
            <LogOut class="w-4 h-4" />
          {/if}
          {t(m.nav_signOut)}
        </button>
      </div>

      {#if !isAuthConfigured}
        <div class="mt-4 alert alert-info flex flex-col gap-1">
          <p class="font-bold">{t(m.settings_account_auth_disabled_warning)}</p>
          <p class="text-sm opacity-90">
            {t(m.settings_account_auth_disabled_instructions)}
            <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded">AUTH_MODE</code>
            <a
              href="https://pixelflare.cc/docs/deploy/config/authentication"
              target="_blank"
              class="underline font-medium"
              rel="noopener noreferrer">{t(m.settings_account_auth_docs_link)}</a
            >
            {t(m.settings_account_auth_docs_suffix)}
          </p>
        </div>
      {/if}
    {/if}
  </SettingsCard>

  <!-- Danger Zone -->
  <div class="card bg-base-200 border-2 border-error/20">
    <div class="card-body">
      <h3 class="card-title text-lg text-error">
        <TriangleAlert class="w-5 h-5" />
        {t(m.settings_account_dangerZone)}
      </h3>
      <p class="text-sm text-base-content/70">{t(m.settings_account_dangerZone_description)}</p>

      <div class="divider"></div>

      <div>
        <h4 class="font-medium mb-2">{t(m.settings_account_deleteAccount)}</h4>
        <p class="text-sm opacity-70 mb-4">
          {t(m.settings_account_deleteAccount_description)}
        </p>

        <button class="btn btn-error btn-outline" disabled>
          <Trash2 class="w-4 h-4" />
          {t(m.settings_account_deleteAccount)}
        </button>

        <ComingSoonAlert type="warning" message={t(m.settings_account_delete_admin)} />
      </div>
    </div>
  </div>
</div>
