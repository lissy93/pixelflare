<script lang="ts">
  import { onMount } from 'svelte';
  import { LogOut } from '@lucide/svelte';
  import SettingsCard from '$lib/components/settings/SettingsCard.svelte';
  import { getUserInfo, type UserInfo } from '$lib/api/client';
  import { authStore } from '$lib/stores/auth.svelte';
  import { tooltip } from '$lib/actions/tooltip';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    userInfo?: UserInfo | null;
    compact?: boolean;
  }

  const { userInfo: externalUserInfo, compact = false }: Props = $props();

  let internalUserInfo: UserInfo | null = $state(null);
  let loggingOut = $state(false);

  const userInfo = $derived(externalUserInfo ?? internalUserInfo);
  const loading = $derived(!externalUserInfo && !internalUserInfo);

  onMount(async () => {
    if (!externalUserInfo) {
      internalUserInfo = await getUserInfo();
    }
  });

  async function handleLogout() {
    loggingOut = true;
    try {
      await authStore.logout();
    } catch (error) {
      handleError(error, {
        operation: 'logout',
        component: 'AuthenticationMethodCard',
        toast: 'Logout failed',
      });
      loggingOut = false;
    }
  }

  function getGravatarUrl(email: string | undefined): string {
    if (!email) return '';
    const hash = crypto.subtle
      ? ''
      : btoa(email.toLowerCase().trim()).replace(/=/g, '').toLowerCase();
    return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=200`;
  }

  const profileImage = $derived.by(() => {
    if (userInfo?.email === 'dev-user@local')
      return 'https://pixelflare.cc/alicia/assets/pixelflare-dev-profile-image/w128';
    if (!userInfo) return null;
    if (userInfo.image) return userInfo.image;
    if (userInfo.email) return getGravatarUrl(userInfo.email);
    return null;
  });

  const displayName = $derived.by(() => {
    if (!userInfo) return null;
    return userInfo.name || userInfo.email?.split('@')[0] || userInfo.owner;
  });

  const authProvider = $derived.by(() => {
    if (!userInfo || compact) return '';
    if (userInfo.authMode === 'cloudflare-access') {
      return userInfo.provider ? `OAuth via ${userInfo.provider}` : 'OAuth Provider';
    }
    if (userInfo.authMode === 'authjs') {
      return userInfo.provider ? `OAuth via ${userInfo.provider}` : 'OAuth';
    }
    if (userInfo.authMode === 'no-auth') return 'No Authentication';
    if (userInfo.authMode === 'mock') return 'Mock Authentication';
    return 'Unknown';
  });

  const authDescription = $derived.by(() => {
    if (!userInfo) return '';
    if (compact) {
      if (userInfo.authMode === 'cloudflare-access')
        return 'Authenticated with Cloudflare Zero Trust';
      if (userInfo.authMode === 'authjs' && userInfo.provider)
        return `Logged in via ${userInfo.provider}`;
      if (userInfo.authMode === 'no-auth') return 'No authentication';
      if (userInfo.authMode === 'mock') return 'Using mock authentication';
      return 'Authenticated';
    }
    if (userInfo.authMode === 'cloudflare-access') {
      return userInfo.provider
        ? `Secured with Cloudflare Access using ${userInfo.provider} for identity verification`
        : 'Secured with Cloudflare Access using OAuth for identity verification';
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

{#snippet userCard()}
  {#if loading}
    <div class="flex items-center gap-3 p-4 bg-base-300 rounded-lg">
      <span class="loading loading-spinner"></span>
      <span>{t(m.common_loading)}</span>
    </div>
  {:else if userInfo}
    <div class="flex items-center gap-4 p-4 bg-base-300 rounded-lg">
      {#if profileImage}
        <div class="avatar">
          <div class="w-16 h-16 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
            <img src={profileImage} alt={displayName || 'User avatar'} />
          </div>
        </div>
      {/if}

      <div class="flex-1">
        {#if displayName}
          <div class="font-semibold text-lg">
            {displayName}
            {#if compact && (userInfo.email || userInfo.owner)}
              <span class="font-normal text-sm opacity-70">
                ({userInfo.email || userInfo.owner})
              </span>
            {/if}
          </div>
        {/if}
        {#if !compact}
          <div class="font-medium text-base opacity-90">{authProvider}</div>
        {/if}
        <div class="text-sm opacity-70 mt-1">{authDescription}</div>
      </div>

      {#if !compact}
        <div
          class="badge badge-lg"
          class:badge-success={isAuthConfigured}
          class:badge-warning={userInfo.authMode === 'no-auth' || userInfo.authMode === 'mock'}
        >
          {isAuthConfigured ? t(m.settings_account_secured) : t(m.settings_account_unsecured)}
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

{#if compact}
  {@render userCard()}
{:else}
  <SettingsCard
    id="account-auth"
    title={t(m.settings_account_authMethod)}
    description={t(m.settings_account_authMethod_description)}
  >
    <div class="mt-4">
      {@render userCard()}
    </div>

    {#if userInfo?.email || userInfo?.owner}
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
      <div class="mt-4 alert alert-info flex flex-col gap-1 items-start">
        <p class="font-bold">{t(m.settings_account_auth_disabled_warning)}</p>
        <p class="text-sm opacity-90">
          {t(m.settings_account_auth_disabled_instructions)}
          <code class="text-xs bg-base-300/10 px-1 py-0.5 rounded">AUTH_MODE</code>
          <a
            href="https://pixelflare.cc/docs/deploy/config/authentication"
            target="_blank"
            class="underline font-medium"
            rel="noopener noreferrer"
          >
            {t(m.settings_account_auth_docs_link)}
          </a>
          {t(m.settings_account_auth_docs_suffix)}
        </p>
      </div>
    {/if}
  </SettingsCard>
{/if}
