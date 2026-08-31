<script lang="ts">
  import { CircleAlert } from '@lucide/svelte';
  import { parseAccessCodeInput, isTokenExpired } from '$lib/utils/access-code';
  import { t, m } from '$lib/utils/language';

  interface Props {
    onAccessGranted: (token: string) => void;
  }

  const { onAccessGranted }: Props = $props();

  let accessCodeInput = $state('');
  let accessCodeError = $state<string | null>(null);
  let isValidating = $state(false);

  function handleSubmit() {
    accessCodeError = null;
    isValidating = true;

    const token = parseAccessCodeInput(accessCodeInput);

    if (!token) {
      accessCodeError = 'Invalid access code format';
      isValidating = false;
      return;
    }

    if (isTokenExpired(token)) {
      accessCodeError = 'Access code has expired';
      isValidating = false;
      return;
    }

    onAccessGranted(token);
    isValidating = false;
  }
</script>

<div class="w-full max-w-md bg-base-300 p-6 rounded-lg shadow-lg">
  <div class="flex items-center gap-2 mb-3">
    <h3 class="text-lg font-semibold">{t(m.encryption_accessCode)}</h3>
  </div>
  <p class="text-sm text-base-content/70 mb-4">
    To view this image, you need to first decrypt it, by providing a valid access code from the
    image owner.
  </p>
  <form
    onsubmit={(e) => {
      e.preventDefault();
      handleSubmit();
    }}
    class="space-y-3"
  >
    <input
      type="password"
      bind:value={accessCodeInput}
      placeholder={t(m.encryption_pasteAccessCode)}
      class="input input-bordered w-full font-mono text-sm"
      disabled={isValidating}
    />
    <button
      type="submit"
      class="btn btn-primary w-full"
      disabled={isValidating || !accessCodeInput.trim()}
    >
      {#if isValidating}
        <span class="loading loading-spinner loading-sm"></span>
        Validating...
      {:else}
        Unlock Image
      {/if}
    </button>
  </form>
  {#if accessCodeError}
    <div class="alert alert-error mt-3 py-2">
      <CircleAlert class="w-4 h-4" />
      <span class="text-sm">{accessCodeError}</span>
    </div>
  {/if}
</div>
