<script lang="ts">
  import { Copy, Check, Share2 } from '@lucide/svelte';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';

  interface Props {
    isOpen?: boolean;
    title: string;
    url: string;
    shareText?: string;
    onClose: () => void;
  }

  /* eslint-disable prefer-const */
  let { isOpen = $bindable(false), title, url, shareText, onClose }: Props = $props();
  /* eslint-enable prefer-const */

  let copied = $state(false);

  const canShare = $derived(typeof navigator !== 'undefined' && navigator.share !== undefined);
  const displayShareText = $derived(shareText || `Check out: ${title}`);

  async function handleShare() {
    if (canShare) {
      try {
        await navigator.share({
          title,
          text: displayShareText,
          url,
        });
        toast.success('Shared successfully');
      } catch (err) {
        // User cancelled or share failed
        if ((err as Error).name !== 'AbortError') {
          // Fallback to copy if share failed
          handleCopyLink();
        }
      }
    } else {
      // Fallback to copy link
      handleCopyLink();
    }
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(url).then(
      () => {
        copied = true;
        toast.success('Link copied to clipboard');
        setTimeout(() => (copied = false), 2000);
      },
      (err) =>
        handleError(err, {
          operation: 'Copy link',
          component: 'ShareModal',
          toast: 'Failed to copy to clipboard',
        })
    );
  }
</script>

<dialog class="modal" class:modal-open={isOpen}>
  <div class="modal-box">
    <h3 class="font-bold text-lg mb-4">Share</h3>

    <div class="space-y-4">
      <!-- Share Button (or Copy Link Fallback) -->
      {#if canShare}
        <button onclick={handleShare} class="btn btn-primary w-full gap-2">
          <Share2 class="w-4 h-4" />
          Share
        </button>
      {/if}

      <!-- Public URL -->
      <div>
        <label for="share-url" class="label">
          <span class="label-text font-medium">Link</span>
        </label>
        <div class="join w-full">
          <input
            id="share-url"
            type="text"
            value={url}
            readonly
            class="input input-bordered join-item flex-1 font-mono text-sm"
          />
          <button onclick={handleCopyLink} class="btn join-item">
            {#if copied}
              <Check class="w-4 h-4" />
            {:else}
              <Copy class="w-4 h-4" />
            {/if}
          </button>
        </div>
      </div>
    </div>

    <div class="modal-action">
      <button onclick={onClose} class="btn">Close</button>
    </div>
  </div>
  <form method="dialog" class="modal-backdrop">
    <button onclick={onClose}>close</button>
  </form>
</dialog>
