<script lang="ts">
  import { CircleCheck, ShieldEllipsis, Copy, Check } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';
  import { t, m } from '$lib/utils/language';
  import type { ApiKeyScope } from '$shared/types';

  interface Props {
    open: boolean;
    creating: boolean;
    generatedKey?: string;
    onClose: () => void;
    onCreate: (
      scopes: ApiKeyScope[],
      name?: string,
      expiresInDays?: number,
      allowedIps?: string[]
    ) => Promise<void>;
  }

  /* eslint-disable prefer-const */
  let { open = $bindable(), creating, generatedKey, onClose, onCreate }: Props = $props();
  /* eslint-enable prefer-const */

  let keyName = $state('');
  let scopes = $state({ read: true, write: false, delete: false });
  let copied = $state(false);
  let expiresIn = $state<number | undefined>(undefined);
  let allowedIpsText = $state('');

  async function handleSubmit() {
    const selectedScopes: ApiKeyScope[] = [];
    if (scopes.read) selectedScopes.push('read');
    if (scopes.write) selectedScopes.push('write');
    if (scopes.delete) selectedScopes.push('delete');

    const allowedIps = allowedIpsText.trim()
      ? allowedIpsText
          .split(',')
          .map((ip) => ip.trim())
          .filter(Boolean)
      : undefined;

    await onCreate(selectedScopes, keyName.trim() || undefined, expiresIn, allowedIps);
  }

  async function copyKey() {
    if (!generatedKey) return;
    try {
      await navigator.clipboard.writeText(generatedKey);
      toast.success('API key copied to clipboard');
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      toast.error('Failed to copy key');
    }
  }

  function handleClose() {
    keyName = '';
    scopes = { read: true, write: false, delete: false };
    copied = false;
    expiresIn = undefined;
    allowedIpsText = '';
    onClose();
  }
</script>

<dialog class="modal" class:modal-open={open}>
  <div class="modal-box max-w-2xl">
    <h3 class="font-bold text-lg mb-4">{t(m.api_keys_create_modal_title)}</h3>

    {#if generatedKey}
      <div class="alert alert-soft alert-success mb-4">
        <CircleCheck class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">{t(m.api_keys_created_title)}</p>
          <p class="text-sm">
            {t(m.api_keys_created_message, {
              scopes: [scopes.read && 'read', scopes.write && 'write', scopes.delete && 'delete']
                .filter(Boolean)
                .join(', '),
            })}
          </p>
        </div>
      </div>

      <div class="mb-4">
        <div class="flex items-center justify-between mb-2">
          <p class="text-sm font-medium">{t(m.api_keys_copy_warning)}</p>
          <button
            type="button"
            class="btn btn-sm btn-primary gap-2"
            onclick={copyKey}
            aria-label={t(m.apiKeys_copyApiKey)}
          >
            {#if copied}
              <Check class="w-4 h-4" />
              {t(m.api_keys_copied)}
            {:else}
              <Copy class="w-4 h-4" />
              {t(m.api_keys_copy)}
            {/if}
          </button>
        </div>
        <code class="block p-3 bg-base-300 rounded text-xs break-all font-mono select-all">
          {generatedKey}
        </code>
      </div>

      <hr class="my-4 border-base-content opacity-20" />

      <div class="alert alert-soft alert-warning">
        <ShieldEllipsis class="w-5 h-5" />
        <div class="w-full">
          <p class="font-semibold">{t(m.api_keys_security_notice)}</p>
          <p class="text-sm">
            {t(m.api_keys_security_message)}
          </p>
        </div>
      </div>
      <div class="modal-action">
        <button type="button" class="btn btn-primary w-full" onclick={handleClose}
          >{t(m.api_keys_done)}</button
        >
      </div>
    {:else}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        class="space-y-4"
      >
        <div class="form-control">
          <label for="keyName" class="label">
            <span class="label-text font-medium">{t(m.api_keys_name_label)}</span>
          </label>
          <input
            id="keyName"
            type="text"
            class="input input-bordered w-full"
            placeholder={t(m.api_keys_name_placeholder)}
            bind:value={keyName}
            disabled={creating}
          />
          <span class="label-text-alt opacity-70 mt-1">{t(m.api_keys_name_hint)}</span>
        </div>

        <div class="form-control">
          <div class="label">
            <span class="label-text font-medium">{t(m.api_keys_scopes_label)}</span>
          </div>
          <div class="space-y-2 flex flex-col">
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.read}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">{t(m.api_keys_scope_read)}</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.write}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">{t(m.api_keys_scope_write)}</span>
            </label>
            <label class="label cursor-pointer justify-start gap-3">
              <input
                type="checkbox"
                bind:checked={scopes.delete}
                class="checkbox"
                disabled={creating}
              />
              <span class="label-text">{t(m.api_keys_scope_delete)}</span>
            </label>
          </div>
        </div>

        <div class="form-control">
          <label for="expiresIn" class="label">
            <span class="label-text font-medium">{t(m.api_keys_expiration_label)}</span>
          </label>
          <select
            id="expiresIn"
            class="select select-bordered w-full"
            bind:value={expiresIn}
            disabled={creating}
          >
            <option value={undefined}>{t(m.api_keys_never_expires)}</option>
            <option value={7}>{t(m.api_keys_7_days)}</option>
            <option value={30}>{t(m.api_keys_30_days)}</option>
            <option value={90}>{t(m.api_keys_90_days)}</option>
            <option value={365}>{t(m.api_keys_365_days)}</option>
          </select>
          <span class="label-text-alt opacity-70 mt-1">{t(m.api_keys_expiration_hint)}</span>
        </div>

        <div class="form-control">
          <label for="allowedIps" class="label">
            <span class="label-text font-medium">{t(m.api_keys_allowed_ips_label)}</span>
          </label>
          <textarea
            id="allowedIps"
            class="textarea textarea-bordered w-full"
            placeholder={t(m.api_keys_allowed_ips_placeholder)}
            rows="2"
            bind:value={allowedIpsText}
            disabled={creating}
          ></textarea>
          <span class="label-text-alt opacity-70 mt-1">{t(m.api_keys_allowed_ips_hint)}</span>
        </div>

        <div class="modal-action">
          <button type="button" class="btn" onclick={handleClose} disabled={creating}>
            {t(m.common_cancel)}
          </button>
          <button type="submit" class="btn btn-primary" disabled={creating}>
            {creating ? t(m.api_keys_creating) : t(m.api_keys_create_key_button)}
          </button>
        </div>
      </form>
    {/if}
  </div>
  <form method="dialog" class="modal-backdrop">
    <button type="button" onclick={handleClose} aria-label={t(m.common_closeModal)}>close</button>
  </form>
</dialog>
