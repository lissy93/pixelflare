<script lang="ts">
  import { Share2, Link, Code, Download, Check } from 'lucide-svelte';
  import toast from './Toast';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    url: string;
    title: string;
    imageUrl?: string;
    embedCode?: string;
    downloadUrl?: string;
    downloadFilename?: string;
    compact?: boolean;
  }

  const {
    url,
    title,
    imageUrl,
    embedCode,
    downloadUrl,
    downloadFilename,
    compact = false,
  }: Props = $props();

  let showEmbedModal = $state(false);
  let embedCopied = $state(false);

  function copyLink() {
    navigator.clipboard.writeText(url).then(
      () => toast.success('Link copied to clipboard'),
      (err) =>
        handleError(err, {
          operation: 'Copy link',
          component: 'ShareButtons',
          toast: 'Failed to copy to clipboard',
        })
    );
  }

  function copyImageUrl() {
    if (!imageUrl) return;
    navigator.clipboard.writeText(imageUrl).then(
      () => toast.success('Image URL copied to clipboard'),
      (err) =>
        handleError(err, {
          operation: 'Copy image URL',
          component: 'ShareButtons',
          toast: 'Failed to copy to clipboard',
        })
    );
  }

  function copyEmbedCode() {
    if (!embedCode) return;
    navigator.clipboard.writeText(embedCode).then(
      () => {
        embedCopied = true;
        toast.success('Embed code copied to clipboard');
        setTimeout(() => (embedCopied = false), 2000);
      },
      (err) =>
        handleError(err, {
          operation: 'Copy embed code',
          component: 'ShareButtons',
          toast: 'Failed to copy to clipboard',
        })
    );
  }

  function openEmbedModal() {
    showEmbedModal = true;
  }

  function closeEmbedModal() {
    showEmbedModal = false;
    embedCopied = false;
  }

  function download() {
    if (!downloadUrl || !downloadFilename) return;
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = downloadFilename;
    link.click();
    toast.success('Download started');
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          url,
        });
      } catch (err) {
        // User cancelled or error occurred
        if (err instanceof Error && err.name !== 'AbortError') {
          copyLink();
        }
      }
    } else {
      copyLink();
    }
  }
</script>

{#if compact}
  <div class="flex gap-2">
    <button class="btn btn-sm btn-ghost gap-2" onclick={share} title="Share">
      <Share2 class="w-4 h-4" />
      Share
    </button>
    {#if embedCode}
      <button class="btn btn-sm btn-ghost gap-2" onclick={openEmbedModal} title="Embed">
        <Code class="w-4 h-4" />
        Embed
      </button>
    {/if}
    {#if downloadUrl}
      <button class="btn btn-sm btn-ghost gap-2" onclick={download} title="Download">
        <Download class="w-4 h-4" />
        Download
      </button>
    {/if}
  </div>
{:else}
  <div class="card bg-base-200">
    <div class="card-body">
      <h3 class="font-semibold mb-3">Share</h3>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-sm gap-2" onclick={share}>
          <Share2 class="w-4 h-4" />
          Share Link
        </button>
        <button class="btn btn-sm gap-2" onclick={copyLink}>
          <Link class="w-4 h-4" />
          Copy Link
        </button>
        {#if imageUrl}
          <button class="btn btn-sm gap-2" onclick={copyImageUrl}>
            <Link class="w-4 h-4" />
            Copy Image URL
          </button>
        {/if}
        {#if embedCode}
          <button class="btn btn-sm gap-2" onclick={openEmbedModal}>
            <Code class="w-4 h-4" />
            Embed Code
          </button>
        {/if}
        {#if downloadUrl}
          <button class="btn btn-sm gap-2" onclick={download}>
            <Download class="w-4 h-4" />
            Download
          </button>
        {/if}
      </div>
    </div>
  </div>
{/if}

<!-- Embed Code Modal -->
{#if showEmbedModal && embedCode}
  <div class="modal modal-open">
    <div class="modal-box">
      <h3 class="font-bold text-lg mb-4">{t(m.common_embedCode)}</h3>

      <div class="form-control">
        <div class="label">
          <span class="label-text">Copy this code to embed the image:</span>
        </div>
        <div class="relative">
          <textarea
            class="textarea textarea-bordered w-full font-mono text-sm"
            rows="4"
            readonly
            value={embedCode}
            onclick={(e) => e.currentTarget.select()}
          ></textarea>
        </div>
      </div>

      <div class="modal-action">
        <button class="btn btn-ghost" onclick={closeEmbedModal}>Close</button>
        <button class="btn btn-primary gap-2" onclick={copyEmbedCode}>
          {#if embedCopied}
            <Check class="w-4 h-4" />
            Copied!
          {:else}
            <Code class="w-4 h-4" />
            Copy Code
          {/if}
        </button>
      </div>
    </div>
    <div
      class="modal-backdrop"
      onclick={closeEmbedModal}
      onkeydown={(e) => e.key === 'Enter' && closeEmbedModal()}
      role="button"
      tabindex="-1"
      aria-label={t(m.common_closeModal)}
    ></div>
  </div>
{/if}
