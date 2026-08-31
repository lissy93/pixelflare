<script lang="ts">
  import { Clock, TriangleAlert } from '@lucide/svelte';
  import { EXPIRATION_OPTIONS, type ExpirationKey } from '@pixflare/config';
  import { updateImage } from '$lib/api/client';
  import { handleError } from '$lib/utils/errors';
  import toast from '$lib/components/ui/Toast';
  import Select from '$lib/components/form/Select.svelte';
  import type { ImageResource } from '$shared/types';
  import { t, m } from '$lib/utils/language';

  interface Props {
    image: ImageResource;
    onUpdate?: (updatedImage: ImageResource) => void;
  }

  const { image, onUpdate }: Props = $props();

  let updating = $state(false);
  let selectedExpiration = $state<ExpirationKey>('forever');

  // Calculate time remaining
  const timeRemaining = $derived.by(() => {
    if (!image.expiration_date) return null;

    const now = new Date();
    const expiryDate = new Date(image.expiration_date);
    const diffMs = expiryDate.getTime() - now.getTime();

    if (diffMs <= 0) return { expired: true, text: 'Expired' };

    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (days > 0) {
      return {
        expired: false,
        text: `${days} ${days === 1 ? 'day' : 'days'}`,
        hours: hours > 0 ? `${hours}h` : null,
      };
    } else if (hours > 0) {
      return {
        expired: false,
        text: `${hours} ${hours === 1 ? 'hour' : 'hours'}`,
        minutes: minutes > 0 ? `${minutes}m` : null,
      };
    } else {
      return {
        expired: false,
        text: `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`,
      };
    }
  });

  // Get urgency level for styling
  const urgency = $derived.by(() => {
    if (!image.expiration_date) return 'none';

    const now = new Date();
    const expiryDate = new Date(image.expiration_date);
    const diffMs = expiryDate.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours <= 0) return 'expired';
    if (diffHours < 24) return 'critical';
    if (diffHours < 72) return 'warning';
    return 'normal';
  });

  async function handleUpdateExpiration() {
    if (updating) return;

    updating = true;

    try {
      const updatedImage = await updateImage(image.id, {
        expiration: selectedExpiration,
      });

      toast.success(selectedExpiration === 'forever' ? 'Expiration removed' : 'Expiration updated');

      if (onUpdate) {
        onUpdate(updatedImage);
      }
    } catch (err) {
      handleError(err, {
        operation: 'Update expiration',
        component: 'ExpirationSection',
        toast: 'Failed to update expiration',
      });
    } finally {
      updating = false;
    }
  }
</script>

{#if image.expiration_date}
  <div class="card bg-base-200 shadow-lg">
    <div class="card-body">
      <h2 class="card-title flex items-center gap-2">
        <Clock class="w-5 h-5" />
        Expiring Image
      </h2>

      <!-- Time Remaining Display -->
      <div class="space-y-3">
        {#if timeRemaining}
          <div
            class="alert {urgency === 'expired'
              ? 'alert-error'
              : urgency === 'critical'
                ? 'alert-error'
                : urgency === 'warning'
                  ? 'alert-warning'
                  : 'alert-info'}"
          >
            <TriangleAlert class="w-5 h-5" />
            <div>
              <div class="font-semibold">
                {#if timeRemaining.expired}
                  This image has expired
                {:else}
                  Time remaining: {timeRemaining.text}
                  {#if timeRemaining.hours || timeRemaining.minutes}
                    {timeRemaining.hours || ''} {timeRemaining.minutes || ''}
                  {/if}
                {/if}
              </div>
              <div class="text-sm opacity-80">
                {#if timeRemaining.expired}
                  It will be automatically deleted soon
                {:else if urgency === 'critical'}
                  Less than 24 hours left before automatic deletion
                {:else if urgency === 'warning'}
                  Less than 3 days left before automatic deletion
                {:else}
                  Image will be automatically deleted when the timer expires
                {/if}
              </div>
            </div>
          </div>
        {/if}

        <details>
          <summary class="cursor-pointer hover:underline">{t(m.image_expiration)}</summary>
          <p class="text-sm opacity-70">
            When this image was uploaded, an expiration date was set, to auto-delete it on {new Date(
              image.expiration_date
            ).toLocaleString()}.
            <br /><br />
            You can update or remove the expiration below, or visit the
            <a class="underline" href="/app/recycle-bin#expiring-soon">archive</a>
            page to bulk update (extend, remove) all expiring images.
            <br />
            Note that the image may still be viewable in some countries for upto 24 hours after expiration
            due to caching, before being permanently deleted across all servers.
          </p>
        </details>

        <!-- Expiration Management -->
        <div class="space-y-3">
          <p class="text-sm opacity-70">Extend or remove expiration:</p>

          <div class="flex gap-2 items-end">
            <div class="flex-1">
              <Select
                id="expiration-update"
                label=""
                bind:value={selectedExpiration}
                disabled={updating}
              >
                {#each EXPIRATION_OPTIONS as option}
                  <option value={option.key}>{option.name}</option>
                {/each}
              </Select>
            </div>

            <button
              class="btn btn-primary"
              onclick={handleUpdateExpiration}
              disabled={updating}
              type="button"
            >
              {#if updating}
                <span class="loading loading-spinner loading-sm"></span>
                Updating...
              {:else}
                Update
              {/if}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
