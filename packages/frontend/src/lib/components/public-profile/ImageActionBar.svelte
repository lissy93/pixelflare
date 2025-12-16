<script lang="ts">
  import { Share2, Link as LinkIcon, Copy, Download, Code } from 'lucide-svelte';
  import toast from '$lib/components/ui/Toast';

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

  function copyImageUrl() {
    navigator.clipboard.writeText(imageUrl).then(() => {
      toast.success('Image URL copied');
    });
  }

  async function copyImage() {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      toast.success('Image copied to clipboard');
    } catch {
      toast.error('Failed to copy image');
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
    } catch {
      toast.error('Failed to download image');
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
          navigator.clipboard.writeText(window.location.href).then(() => {
            toast.success('Link copied to clipboard');
          });
        }
      }
    } else {
      navigator.clipboard.writeText(window.location.href).then(() => {
        toast.success('Link copied to clipboard');
      });
    }
  }
</script>

<div
  class="absolute inset-0 z-10 flex items-end justify-center"
  role="toolbar"
  aria-label="Image actions"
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
        title="Share"
        aria-label="Share image"
      >
        <Share2 class="w-4 h-4" />
        <span class="hidden sm:inline">Share</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={copyImageUrl}
        title="Copy Direct URL"
        aria-label="Copy image URL"
      >
        <LinkIcon class="w-4 h-4" />
        <span class="hidden sm:inline">Copy URL</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={copyImage}
        title="Copy Image"
        aria-label="Copy image to clipboard"
      >
        <Copy class="w-4 h-4" />
        <span class="hidden sm:inline">Copy</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={downloadImage}
        title="Download"
        aria-label="Download image"
      >
        <Download class="w-4 h-4" />
        <span class="hidden sm:inline">Download</span>
      </button>

      <button
        class="btn btn-sm btn-ghost gap-2 hover:btn-primary transition-colors"
        onclick={onEmbedClick}
        title="Embed"
        aria-label="View embed code"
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
