<script lang="ts">
  import { goto } from '$app/navigation';
  import { User, ArrowRight, CircleAlert } from '@lucide/svelte';
  import { getPublicProfile } from '$lib/api/client';
  import { handleError, getUserMessage } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  let username = $state('');
  let isSearching = $state(false);
  let error = $state<string | null>(null);

  async function handleSubmit(e: Event) {
    e.preventDefault();

    const normalized = username.trim().toLowerCase().replace(/^@/, '');

    if (!normalized) return;

    error = null;
    isSearching = true;

    try {
      await getPublicProfile(normalized);
      goto(`/u/${normalized}`);
    } catch (err) {
      handleError(err, { operation: 'Check user profile', component: 'UserSearchCard' });
      error = getUserMessage(err) || 'User not found';
    } finally {
      isSearching = false;
    }
  }
</script>

<div class="w-full max-w-md space-y-6 bg-base-200 p-8 rounded-lg shadow-lg flex-1">
  <div class="text-center space-y-3">
    <div class="flex justify-center">
      <div class="p-4 bg-primary/10 rounded-full">
        <User class="w-12 h-12 text-primary" />
      </div>
    </div>
    <h1 class="text-3xl font-bold">{t(m.public_findUser)}</h1>
    <p class="text-base-content/70">{t(m.public_enterUsername)}</p>
  </div>

  <form onsubmit={handleSubmit} class="space-y-4">
    <div class="form-control">
      <label class="label" for="username">
        <span class="label-text font-medium">Username</span>
      </label>
      <input
        id="username"
        type="text"
        bind:value={username}
        placeholder="e.g. johndoe"
        class="input input-bordered w-full"
        disabled={isSearching}
        autocomplete="off"
        autocapitalize="none"
      />
    </div>

    {#if error}
      <div class="alert alert-error">
        <CircleAlert class="w-4 h-4" />
        <span class="text-sm">{error}</span>
      </div>
    {/if}

    <button
      type="submit"
      class="btn btn-primary w-full gap-2"
      disabled={isSearching || !username.trim()}
    >
      {#if isSearching}
        <span class="loading loading-spinner loading-sm"></span>
        Searching...
      {:else}
        {t(m.public_viewProfile)}
        <ArrowRight class="w-4 h-4" />
      {/if}
    </button>
  </form>
</div>
