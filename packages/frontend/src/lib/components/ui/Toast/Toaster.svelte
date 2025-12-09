<script lang="ts">
  import { browser } from '$app/environment';
  import { dismiss, toasts } from './toast.svelte';

  const { zIndex = 50 }: { zIndex?: number } = $props();

  // Reactive derived values - only compute on client side
  const toastPositions = $derived(
    browser ? new Set(toasts.map((toast) => toast.options.position)) : new Set<string>()
  );

  const positionGroups = $derived(
    Array.from(toastPositions).map((position) => {
      const [vertical, horizontal] = position.split('-');
      return {
        vertical,
        horizontal,
        toasts: toasts.filter((t) => t.options.position === position),
      };
    })
  );
</script>

{#each positionGroups as { vertical, horizontal, toasts: groupToasts }}
  <div
    class="toast toast-{vertical} toast-{horizontal}"
    class:items-start={horizontal === 'start'}
    class:items-center={horizontal === 'center'}
    class:items-end={horizontal === 'end'}
    style="z-index: {zIndex};"
  >
    {#each groupToasts as toast (toast.id)}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        id="toast-{toast.id}"
        role="alert"
        class="alert w-fit min-w-64 max-w-md transition-all duration-300 ease-in-out cursor-pointer shadow-lg"
        class:alert-info={toast.type === 'info'}
        class:alert-success={toast.type === 'success'}
        class:alert-warning={toast.type === 'warning'}
        class:alert-error={toast.type === 'error'}
        class:cursor-default={!toast.options.dismissOnClick}
        onclick={() => toast.options.dismissOnClick && dismiss(toast.id)}
        onkeydown={(e) => {
          if (toast.options.dismissOnClick && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            dismiss(toast.id);
          }
        }}
        tabindex={toast.options.dismissOnClick ? 0 : -1}
      >
        {#if toast.options.icon}
          {@const Icon = toast.options.icon}
          {#if typeof Icon === 'string'}
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html Icon}
          {:else}
            {@const iconClass = toast.type === 'loading' ? 'w-5 h-5 animate-spin' : 'w-5 h-5'}
            <Icon class={iconClass} />
          {/if}
        {/if}

        <div class="flex-1">
          {#if typeof toast.message === 'string'}
            <span class="text-sm">{toast.message}</span>
          {:else}
            {@const MessageComponent = toast.message}
            <MessageComponent {toast} {...toast.options.props || {}} />
          {/if}
        </div>

        {#if toast.options.dismissOnClick}
          <button
            type="button"
            class="btn btn-ghost btn-xs btn-circle"
            onclick={(e) => {
              e.stopPropagation();
              dismiss(toast.id);
            }}
            aria-label="Dismiss"
          >
            ✕
          </button>
        {/if}
      </div>
    {/each}
  </div>
{/each}
