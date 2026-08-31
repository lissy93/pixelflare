<script lang="ts">
  import { Share2, Link as LinkIcon, Copy, Download, Code } from '@lucide/svelte';
  import toast from '$lib/components/ui/Toast';
  import { handleError } from '$lib/utils/errors';
  import { t, m } from '$lib/utils/language';

  interface Props {
    imageUrl: string;
    filename: string;
    onEmbedClick: () => void;
  }

  const { imageUrl, filename, onEmbedClick }: Props = $props();

  let visible = $state(false);
  let hideTimeout: number | null = null;

  function handleMouseMove() {
    visible = true;
    if (hideTimeout) {
      clearTimeout(hideTimeout);
    }
    hideTimeout = window.setTimeout(() => {
      visible = false;
    }, 2500);
  }

  function handleMouseLeave() {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
    }
    hideTimeout = window.setTimeout(() => {
      visible = false;
    }, 500);
  }

  function copyPageLink() {
    navigator.clipboard.writeText(window.location.href).then(
      () => toast.success('Link copied to clipboard'),
      (err) =>
        handleError(err, {
          operation: 'Copy link',
          component: 'ImageActionBar',
          toast: 'Failed to copy to clipboard',
        })
    );
  }

  function copyImageUrl() {
    navigator.clipboard.writeText(imageUrl).then(
      () => toast.success('Image URL copied'),
      (err) =>
        handleError(err, {
          operation: 'Copy image URL',
          component: 'ImageActionBar',
          toast: 'Failed to copy to clipboard',
        })
    );
  }

  async function copyImage() {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      toast.success('Image copied to clipboard');
    } catch (err) {
      handleError(err, {
        operation: 'Copy image',
        component: 'ImageActionBar',
        toast: 'Failed to copy image',
      });
    }
  }

  async function downloadImage() {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch (err) {
      handleError(err, {
        operation: 'Download image',
        component: 'ImageActionBar',
        toast: 'Failed to download image',
      });
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: filename,
          url: window.location.href,
        });
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          copyPageLink();
        }
      }
    } else {
      copyPageLink();
    }
  }
</script>

<div
  class="absolute inset-0 z-10 flex items-end justify-center"
  role="toolbar"
  aria-label={t(m.public_imageActions)}
  tabindex="-1"
  onmousemove={handleMouseMove}
  onmouseleave={handleMouseLeave}
>
  <div
    class="transition-all duration-300 ease-out"
    class:opacity-0={!visible}
    class:opacity-100={visible}
    class:translate-y-4={!visible}
    class:translate-y-0={visible}
    class:pointer-events-none={!visible}
  >
    <div
      class="flex gap-2 bg-base-100/95 backdrop-blur-md rounded-xl p-3 shadow-2xl border border-base-300"
    >
      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={share}
        title={t(m.common_share)}
        aria-label={t(m.public_shareImage)}
      >
        <Share2 class="w-4 h-4" />
        <span class="hidden sm:inline">{t(m.common_share)}</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={copyImageUrl}
        title={t(m.public_copyDirectUrl)}
        aria-label={t(m.public_copyImageUrl)}
      >
        <LinkIcon class="w-4 h-4" />
        <span class="hidden sm:inline">{t(m.public_copyUrl)}</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={copyImage}
        title={t(m.public_copyImage)}
        aria-label={t(m.public_copyImageToClipboard)}
      >
        <Copy class="w-4 h-4" />
        <span class="hidden sm:inline">{t(m.common_copy)}</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={downloadImage}
        title={t(m.common_download)}
        aria-label={t(m.public_downloadImage)}
      >
        <Download class="w-4 h-4" />
        <span class="hidden sm:inline">{t(m.common_download)}</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={onEmbedClick}
        title={t(m.embed_embedCode)}
        aria-label={t(m.public_viewEmbedCode)}
      >
        <Code class="w-4 h-4" />
        <span class="hidden sm:inline">Embed</span>
      </button>
    </div>
  </div>
</div>

<style>
  @media (prefers-reduced-motion: reduce) {
    .transition-all {
      transition: none;
    }
  }
</style>
