<script lang="ts">
  import { onMount } from 'svelte';
  import { createEventDispatcher } from 'svelte';
  import { createCustomDomain, verifyCustomDomain, deleteCustomDomain } from '$lib/api/client';
  import { logger } from '$lib/utils/logger';
  import { getUserMessage, handleError } from '$lib/utils/errors';
  import { checkPremiumFeatureAccess } from '$lib/utils/billing';
  import type { CustomDomainResource } from '@pixflare/shared/types';
  import { ShieldAlert } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
  import FeatureLockedNotice from '$lib/components/common/FeatureLockedNotice.svelte';

  interface Props {
    domain: CustomDomainResource | null;
  }

  let { domain = $bindable() }: Props = $props();

  const dispatch = createEventDispatcher<{
    updated: CustomDomainResource;
    deleted: void;
  }>();

  let hostname = $state('');
  let isSubmitting = $state(false);
  let isVerifying = $state(false);
  let isDeleting = $state(false);
  let error = $state<string | null>(null);
  let showForm = $state(false);
  let canAccessFeature = $state(true);
  let checkingAccess = $state(true);

  onMount(async () => {
    const access = await checkPremiumFeatureAccess();
    canAccessFeature = access.canAccess;
    checkingAccess = false;
  });

  $effect(() => {
    if (domain) {
      hostname = domain.hostname;
      showForm = false;
    } else {
      hostname = '';
      showForm = true;
    }
  });

  async function handleSubmit() {
    if (!hostname.trim()) {
      error = t(m.settings_custom_domain_error_empty);
      return;
    }

    try {
      isSubmitting = true;
      error = null;

      const data = await createCustomDomain(hostname.trim().toLowerCase());

      domain = data;
      dispatch('updated', data);
      logger.info('Custom domain configured', { hostname: data.hostname });
    } catch (err: unknown) {
      handleError(err, {
        operation: 'Configure custom domain',
        component: 'CustomDomainManager',
        toast: 'Failed to configure custom domain',
      });
      error = getUserMessage(err);
    } finally {
      isSubmitting = false;
    }
  }

  async function handleVerify() {
    try {
      isVerifying = true;
      error = null;

      const data = await verifyCustomDomain();

      if (data.status === 'active' && domain) {
        domain = { ...domain, status: 'active' };
        dispatch('updated', domain);
      }
      logger.info('Verification check completed', { status: data.status });
    } catch (err: unknown) {
      handleError(err, {
        operation: 'Verify custom domain',
        component: 'CustomDomainManager',
        toast: 'Failed to verify custom domain',
      });
      error = getUserMessage(err);
    } finally {
      isVerifying = false;
    }
  }

  async function handleDelete() {
    if (!confirm(t(m.settings_custom_domain_confirm_delete))) {
      return;
    }

    try {
      isDeleting = true;
      error = null;

      await deleteCustomDomain();

      domain = null;
      hostname = '';
      showForm = true;
      dispatch('deleted');
      logger.info('Custom domain deleted');
    } catch (err: unknown) {
      handleError(err, {
        operation: 'Delete custom domain',
        component: 'CustomDomainManager',
        toast: 'Failed to delete custom domain',
      });
      error = getUserMessage(err);
    } finally {
      isDeleting = false;
    }
  }

  function getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'active':
        return 'badge-success';
      case 'pending':
        return 'badge-warning';
      case 'error':
      case 'blocked':
        return 'badge-error';
      default:
        return 'badge-ghost';
    }
  }
</script>

{#if checkingAccess}
  <div class="flex justify-center py-8">
    <span class="loading loading-spinner loading-lg"></span>
  </div>
{:else if !canAccessFeature}
  <FeatureLockedNotice featureName={t(m.settings_custom_domain_title)} />
{:else}
  {#if error}
    <div class="alert alert-error mb-4">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        class="h-6 w-6 shrink-0 stroke-current"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span>{error}</span>
    </div>
  {/if}

  {#if domain}
    <div class="space-y-4">
      <div class="flex items-center justify-between flex-wrap">
        <div class="flex items-center gap-3 bg-base-100 px-2 py-1 rounded-md">
          <span class="text-lg font-mono">{domain.hostname}</span>
          <span class="badge {getStatusBadgeClass(domain.status)}">
            {domain.status}
          </span>
        </div>
        <div class="flex gap-2">
          {#if domain.status === 'pending' || domain.status === 'error'}
            <button class="btn btn-sm btn-primary" onclick={handleVerify} disabled={isVerifying}>
              {#if isVerifying}
                <span class="loading loading-spinner loading-sm"></span>
              {/if}
              {t(m.settings_custom_domain_check_status)}
            </button>
          {/if}
          <button class="btn btn-sm btn-outline btn-info" onclick={() => (showForm = true)}>
            {t(m.settings_custom_domain_change)}
          </button>
          <button
            class="btn btn-sm btn-error btn-outline"
            onclick={handleDelete}
            disabled={isDeleting}
          >
            {#if isDeleting}
              <span class="loading loading-spinner loading-sm"></span>
            {/if}
            {t(m.common_remove)}
          </button>
        </div>
      </div>

      {#if domain.status === 'pending' || domain.status === 'error'}
        <div class="alert alert-warning items-start">
          <div class="flex-1">
            <h3 class="font-bold flex items-center gap-1">
              <ShieldAlert class="w-6 h-6" />
              {t(m.settings_custom_domain_dns_required)}
            </h3>
            <div class="text-sm mt-2 space-y-2">
              <div>
                <p class="font-medium">{t(m.settings_custom_domain_dns_cname)}</p>
                {#if domain.cname_target}
                  <div class="mockup-code text-xs mt-1 overflow-x-auto max-w-full">
                    <pre class="whitespace-pre"><code
                        >{domain.hostname} → {domain.cname_target}</code
                      ></pre>
                  </div>
                {/if}
              </div>

              {#if domain.txt_name && domain.txt_value}
                <div>
                  <p class="font-medium">{t(m.settings_custom_domain_dns_txt)}</p>
                  <div class="mockup-code text-xs mt-1 overflow-x-auto max-w-full">
                    <pre class="whitespace-pre"><code>{domain.txt_name} → {domain.txt_value}</code
                      ></pre>
                  </div>
                </div>
              {/if}

              <p class="mt-3 text-xs opacity-70">
                {t(m.settings_custom_domain_dns_instructions)}
              </p>
            </div>
          </div>
        </div>
      {/if}

      {#if domain.status === 'active'}
        <div class="alert alert-success">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-6 w-6 shrink-0 stroke-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{t(m.settings_custom_domain_active_message)} {domain.hostname}</span>
        </div>
      {/if}

      {#if domain.last_error}
        <div class="alert alert-error text-sm">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="h-5 w-5 shrink-0 stroke-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{domain.last_error}</span>
        </div>
      {/if}
    </div>
  {/if}

  {#if showForm && (!domain || domain.status !== 'active')}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      class="space-y-4 mt-4"
    >
      <div class="form-control">
        <label class="label" for="hostname">
          <span class="label-text">{t(m.settings_custom_domain_subdomain)}</span>
        </label>
        <input
          type="text"
          id="hostname"
          bind:value={hostname}
          placeholder={t(m.settings_custom_domain_domain_placeholder)}
          class="input input-bordered"
          disabled={isSubmitting}
          required
        />
        <div class="label">
          <span class="label-text-alt">
            {t(m.settings_custom_domain_subdomain_hint)}
          </span>
        </div>
      </div>

      <div class="flex gap-2">
        <button type="submit" class="btn btn-primary" disabled={isSubmitting || !hostname.trim()}>
          {#if isSubmitting}
            <span class="loading loading-spinner loading-sm"></span>
          {/if}
          {domain ? t(m.settings_custom_domain_update) : t(m.settings_custom_domain_add)}
        </button>
        {#if domain}
          <button
            type="button"
            class="btn btn-ghost"
            onclick={() => {
              showForm = false;
              hostname = domain?.hostname || '';
            }}
          >
            {t(m.common_cancel)}
          </button>
        {/if}
      </div>
    </form>
  {/if}
{/if}
