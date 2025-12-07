<script lang="ts">
  import {
    Link2,
    Zap,
    Shield,
    TrendingUp,
    Wifi,
    Lock,
    Check,
    Info,
    GlobeLock,
    PackageCheck,
  } from 'lucide-svelte';
  import type { CustomDomainResource } from '@pixflare/shared/types';

  interface Props {
    customDomain: CustomDomainResource | null;
  }

  const { customDomain }: Props = $props();

  const hostname = $derived(customDomain?.hostname || 'cdn.yourdomain.com');

  const urlFormats = $derived([
    {
      title: 'Full Path Format',
      examples: [
        `https://${hostname}/album-name/image.jpg`,
        `https://${hostname}/album-name/image.jpg/w1024`,
      ],
      description: 'Access images by album and filename, optionally with variant',
    },
    {
      title: 'Short ID Format',
      examples: [`https://${hostname}/abc123xyz`, `https://${hostname}/abc123xyz/w512`],
      description: 'Shorter URLs using image ID, ideal for sharing and embedding',
    },
  ]);

  const benefits = [
    {
      icon: Shield,
      title: 'Brand Consistency',
      description: 'Professional embed codes, making it appear as your own CDN, increasing trust',
    },
    {
      icon: Link2,
      title: 'Short, neat URLs',
      description: 'Cleaner image URLs that match your domain name',
    },
    {
      icon: TrendingUp,
      title: 'SEO Benefits',
      description: "Images served from your domain contribute to your site's authority",
    },
    {
      icon: Zap,
      title: 'Same Performance',
      description: "Full CDN acceleration with Cloudflare's global network",
    },
    {
      icon: GlobeLock,
      title: 'Single origin',
      description: 'Improved session handling, as images can access same-domain cookies',
    },
    {
      icon: PackageCheck,
      title: 'Easy migration',
      description: 'Reduce friction when moving to or from another image hosting provider',
    },
  ];

  const steps = [
    {
      icon: Wifi,
      title: 'Add Your Domain',
      description: 'Add your subdomain above',
    },
    {
      icon: Check,
      title: 'DNS Verification',
      description: 'Add DNS records (CNAME and TXT) to verify ownership and point to our CDN',
    },
    {
      icon: Lock,
      title: 'SSL Certificate',
      description: 'We automatically provisions a SSL certificate for HTTPS',
    },
    {
      icon: Zap,
      title: 'Start Using',
      description: 'Once verified and active, access your images via the custom domain',
    },
  ];
</script>

<div class="space-y-6">
  <!-- URL Formats -->
  <div>
    <h3 class="font-semibold text-sm mb-3 flex items-center gap-2">
      <Link2 class="w-4 h-4" />
      URL Formats
    </h3>
    <div class="space-y-4">
      {#each urlFormats as format}
        <div class="space-y-2">
          <div class="text-xs font-medium opacity-70">{format.title}</div>
          <div class="mockup-code text-xs overflow-x-auto">
            {#each format.examples as example}
              <pre data-prefix="$"><code
                  >https://<span class="text-primary">{hostname}</span>{example.replace(
                    `https://${hostname}`,
                    ''
                  )}</code
                ></pre>
            {/each}
          </div>
          <p class="text-xs opacity-60">{format.description}</p>
        </div>
      {/each}
    </div>
  </div>

  <div class="divider my-4"></div>

  <!-- Benefits -->
  <div>
    <h3 class="font-semibold text-sm mb-3 flex items-center gap-2">
      <Zap class="w-4 h-4" />
      Benefits
    </h3>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      {#each benefits as benefit}
        <div class="flex items-start gap-3 p-3 rounded-lg bg-base-100">
          <benefit.icon class="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div>
            <div class="text-sm font-medium mb-1">{benefit.title}</div>
            <div class="text-xs opacity-70">{benefit.description}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <div class="divider my-4"></div>

  <!-- How It Works -->
  <div>
    <h3 class="font-semibold text-sm mb-3">How It Works</h3>
    <div class="space-y-3 text-sm">
      {#each steps as step, i}
        <div class="flex gap-3">
          <div class="badge badge-primary badge-sm shrink-0 mt-0.5">{i + 1}</div>
          <step.icon class="w-4 h-4 text-primary shrink-0 mt-1" />
          <div class="flex-1">
            <div class="font-medium mb-1">{step.title}</div>
            <div class="text-xs opacity-70">{step.description}</div>
          </div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Embed Settings Link -->
  {#if customDomain?.status === 'active'}
    <div class="alert alert-info text-sm">
      <Info class="w-5 h-5 shrink-0" />
      <span>
        You can configure embed codes to use your custom domain in
        <a href="/app/settings/appearance" class="link link-primary">
          Image View & Embed Settings
        </a>
      </span>
    </div>
  {/if}
</div>
