<script lang="ts">
  import { Share2, Mail, Link } from '@lucide/svelte';
  import { handleError } from '$lib/utils/errors';

  interface Props {
    imageUrl: string;
    imageFilename: string;
  }

  const { imageUrl, imageFilename }: Props = $props();

  const pageUrl = $derived(typeof window !== 'undefined' ? window.location.href : imageUrl);
  const shareText = $derived(`Check out this image: ${imageFilename}`);

  interface ShareTarget {
    id: string;
    label: string;
    color: string;
    icon:
      | 'x'
      | 'facebook'
      | 'linkedin'
      | 'reddit'
      | 'pinterest'
      | 'tumblr'
      | 'whatsapp'
      | 'telegram'
      | 'email'
      | 'copy';
    getUrl: (pageUrl: string, text: string, imageUrl: string) => string | null;
  }

  const shareTargets: ShareTarget[] = [
    {
      id: 'x',
      label: 'Share on X',
      color: '#000000',
      icon: 'x',
      getUrl: (url, text) =>
        `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
    {
      id: 'facebook',
      label: 'Share on Facebook',
      color: '#1877F2',
      icon: 'facebook',
      getUrl: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    },
    {
      id: 'linkedin',
      label: 'Share on LinkedIn',
      color: '#0A66C2',
      icon: 'linkedin',
      getUrl: (url) =>
        `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
    {
      id: 'reddit',
      label: 'Share on Reddit',
      color: '#FF4500',
      icon: 'reddit',
      getUrl: (url, text) =>
        `https://reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(text)}`,
    },
    {
      id: 'pinterest',
      label: 'Pin on Pinterest',
      color: '#E60023',
      icon: 'pinterest',
      getUrl: (url, text, img) =>
        `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(img)}&description=${encodeURIComponent(text)}`,
    },
    {
      id: 'tumblr',
      label: 'Share on Tumblr',
      color: '#36465D',
      icon: 'tumblr',
      getUrl: (url, text, img) =>
        `https://www.tumblr.com/widgets/share/tool?canonicalUrl=${encodeURIComponent(url)}&posttype=photo&content=${encodeURIComponent(img)}&caption=${encodeURIComponent(text)}`,
    },
    {
      id: 'whatsapp',
      label: 'Share on WhatsApp',
      color: '#25D366',
      icon: 'whatsapp',
      getUrl: (url, text) =>
        `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text} ${url}`)}`,
    },
    {
      id: 'telegram',
      label: 'Share on Telegram',
      color: '#26A5E4',
      icon: 'telegram',
      getUrl: (url, text) =>
        `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
    {
      id: 'email',
      label: 'Share via Email',
      color: '#64748b',
      icon: 'email',
      getUrl: (url, text) =>
        `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
    },
    {
      id: 'copy',
      label: 'Copy link',
      color: '#6366f1',
      icon: 'copy',
      getUrl: () => null,
    },
  ];

  async function handleShare(target: ShareTarget) {
    if (target.id === 'copy') {
      if (navigator.share) {
        try {
          await navigator.share({ title: imageFilename, text: shareText, url: pageUrl });
          return;
        } catch (err) {
          if ((err as Error).name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(pageUrl);
      } catch (err) {
        handleError(err, {
          operation: 'Copy link',
          component: 'ShareSection',
          toast: 'Failed to copy to clipboard',
        });
      }
      return;
    }

    const shareUrl = target.getUrl(pageUrl, shareText, imageUrl);
    if (shareUrl) {
      if (target.id === 'email') {
        window.location.href = shareUrl;
      } else {
        window.open(shareUrl, '_blank', 'width=600,height=500,noopener,noreferrer');
      }
    }
  }
</script>

<div class="card bg-base-200 shadow-sm">
  <div class="card-body p-4 space-y-4">
    <h3 class="font-semibold flex items-center gap-2">
      <Share2 class="w-4 h-4" />
      Share
    </h3>

    <div class="flex flex-wrap gap-2 justify-center">
      {#each shareTargets as target (target.id)}
        <button
          onclick={() => handleShare(target)}
          class="btn btn-sm btn-square transition-all duration-200"
          style="border-color: {target.color}; color: {target.color}; --hover-bg: {target.color};"
          title={target.label}
          onmouseenter={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.backgroundColor = target.color;
            btn.style.borderColor = target.color;
            btn.style.color = target.color === '#000000' ? '#ffffff' : '#ffffff';
          }}
          onmouseleave={(e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            btn.style.backgroundColor = 'transparent';
            btn.style.borderColor = target.color;
            btn.style.color = target.color;
          }}
        >
          {#if target.icon === 'x'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
              />
            </svg>
          {:else if target.icon === 'facebook'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"
              />
            </svg>
          {:else if target.icon === 'linkedin'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
              />
            </svg>
          {:else if target.icon === 'reddit'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"
              />
            </svg>
          {:else if target.icon === 'pinterest'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"
              />
            </svg>
          {:else if target.icon === 'tumblr'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M14.563 24c-5.093 0-7.031-3.756-7.031-6.411V9.747H5.116V6.648c3.63-1.313 4.512-4.596 4.71-6.469C9.84.051 9.941 0 9.999 0h3.517v6.114h4.801v3.633h-4.82v7.47c.016 1.001.375 2.371 2.207 2.371h.09c.631-.02 1.486-.205 1.936-.419l1.156 3.425c-.436.636-2.4 1.374-4.156 1.404h-.178l.011.002z"
              />
            </svg>
          {:else if target.icon === 'whatsapp'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
              />
            </svg>
          {:else if target.icon === 'telegram'}
            <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path
                d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
              />
            </svg>
          {:else if target.icon === 'email'}
            <Mail class="w-4 h-4" />
          {:else if target.icon === 'copy'}
            <Link class="w-4 h-4" />
          {/if}
        </button>
      {/each}
    </div>
  </div>
</div>
