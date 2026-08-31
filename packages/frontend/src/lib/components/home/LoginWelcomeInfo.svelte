<script lang="ts">
  import { Check } from '@lucide/svelte';

  const features = [
    'Ultra-fast delivery from 300+ global edge locations',
    'Never compress, delete or lose your files',
    'Embed anywhere - websites, emails, docs & more',
    'Full API access, custom domains, S3 backups',
  ];

  const trustBadges = ['No credit card required', '99.99% uptime', 'GDPR Compliant', 'Open source'];
</script>

<div class="flex flex-col gap-6">
  <!-- Badge -->
  <div class="inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 rounded-full w-fit">
    <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
    <span class="text-xs font-medium text-emerald-500 uppercase tracking-wider">
      Enterprise-Grade CDN
    </span>
  </div>

  <!-- Headline -->
  <h2 class="text-2xl font-bold leading-tight">
    Own your images. Serve them <span class="text-emerald-500">fast</span>.
  </h2>

  <!-- Feature bullets -->
  <ul class="space-y-3">
    {#each features as feature}
      <li class="flex items-start gap-3">
        <div
          class="shrink-0 w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center mt-0.5"
        >
          <Check class="w-3.5 h-3.5 text-emerald-500" />
        </div>
        <span class="text-sm text-base-content/70">{feature}</span>
      </li>
    {/each}
  </ul>

  <!-- Trust badges -->
  <div class="pt-4 border-t border-base-300/50">
    <div class="flex flex-wrap items-center gap-2 text-xs text-base-content/50">
      {#each trustBadges as badge, i}
        {#if i > 0}<span>•</span>{/if}
        <span class="font-medium">{badge}</span>
      {/each}
    </div>
  </div>
</div>
