<script lang="ts">
  import { Image, Sparkles } from '@lucide/svelte';
  import { t, m } from '$lib/utils/language';
</script>

<div class="flex-1 w-full max-w-md space-y-2 bg-base-200 p-8 rounded-lg shadow-lg">
  <div class="text-center space-y-3">
    <div class="flex justify-center">
      <div class="p-4 bg-primary/10 rounded-full">
        <Image class="w-12 h-12 text-primary" />
      </div>
    </div>
    <h2 class="text-3xl font-bold">{t(m.public_getStarted)}</h2>
    <p class="text-lg text-base-content/80">{t(m.public_createShareableLibrary)}</p>
  </div>

  <div class="">
    <p class="text-base-content/70 text-sm font-semibold italic">
      The never-expiring, high-res image hosting solution
    </p>
    <p class="text-base-content/70 text-sm">
      On-the-fly resizing, custom domains, real-time stats, AI search, automated S3-sync,
      API-enabled CDN, and so much more!
    </p>

    <div class="pt-2">
      <a href="/login" class="btn btn-primary w-full gap-2">
        Get Started Free
        <Sparkles class="w-4 h-4" />
      </a>
      <p class="text-center text-xs text-base-content/60 mt-2">
        Already have an account?
        <a href="/login" class="link link-primary">{t(m.common_signIn)}</a>
      </p>
    </div>
  </div>
</div>
