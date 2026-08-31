<script lang="ts">
  import { Sparkles, Heart } from '@lucide/svelte';
  import { getSubscription, getBillingPlans } from '$lib/api/client';
  import { logger } from '$lib/utils/logger';

  let visible = $state(false);
  let showUpgrade = $state(false);
  let showSponsor = $state(false);
  let loading = $state(true);

  async function checkDisplay() {
    try {
      const [subscription, plans] = await Promise.all([getSubscription(), getBillingPlans()]);

      const billingEnabled = plans.length > 0;
      const planTier = subscription.plan_tier || 'free';

      // Only show if user is on free plan
      if (planTier !== 'free') {
        visible = false;
        return;
      }

      // If billing is enabled and user is on free plan, show upgrade message
      if (billingEnabled) {
        showUpgrade = true;
        visible = true;
      } else {
        // If billing is disabled (self-hosted), show sponsor message
        showSponsor = true;
        visible = true;
      }
    } catch (err) {
      logger.warn('Failed to check upgrade/sponsor display', { error: err });
      visible = false;
    } finally {
      loading = false;
    }
  }

  // Check after component mounts
  $effect(() => {
    checkDisplay();
  });
</script>

{#if !loading && visible}
  {#if showUpgrade}
    <a href="/app/settings/usage">
      <div class="card bg-base-200 hover:bg-base-300 transition-colors duration-200 cursor-pointer">
        <div class="card-body">
          <div class="flex items-start gap-4">
            <div class="p-3 rounded-lg bg-primary/10">
              <Sparkles class="w-6 h-6 text-primary" />
            </div>
            <div class="flex-1">
              <h2 class="card-title text-lg">Get more from Pixelflare</h2>
              <p class="text-sm text-base-content/70 mt-1">
                Upgrade now, from just $5/month, to unlock all features and increase storage. Your
                support helps us keep Pixelflare running smoothly for everyone.
              </p>
            </div>
          </div>
        </div>
      </div>
    </a>
  {:else if showSponsor}
    <div class="card bg-pink-500/10 border border-pink-500/20">
      <div class="card-body">
        <div class="flex items-start gap-4">
          <div class="p-3 rounded-lg bg-pink-500/10">
            <Heart class="w-6 h-6 text-pink-500" />
          </div>
          <div class="flex-1">
            <h2 class="card-title text-lg">Support Pixelflare</h2>
            <p class="text-sm text-base-content/70 mt-1">
              Enjoying Pixelflare? Consider sponsoring us on GitHub to help cover development costs
              and keep the project going.
              <a
                href="https://github.com/sponsors/lissy93"
                target="_blank"
                rel="noopener noreferrer"
                class="link link-hover font-semibold text-pink-500 ml-1"
              >
                Become a sponsor
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  {/if}
{/if}
