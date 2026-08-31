<script lang="ts">
  import { TriangleAlert } from '@lucide/svelte';
  import { fade, fly } from 'svelte/transition';
  import InlineAlert from './InlineAlert.svelte';

  interface Props {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'warning' | 'info';
    warningMessage?: string;
    requireCheckbox?: boolean;
    checkboxLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
  }

  /* eslint-disable prefer-const */
  let {
    isOpen = $bindable(),
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    warningMessage,
    requireCheckbox = false,
    checkboxLabel = 'I understand this action cannot be undone',
    onConfirm,
    onCancel,
  }: Props = $props();
  /* eslint-enable prefer-const */

  let dialogRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;
  let isChecked = $state(false);

  const variantClasses = {
    danger: 'btn-error',
    warning: 'btn-warning',
    info: 'btn-primary',
  };

  const isConfirmDisabled = $derived(requireCheckbox && !isChecked);

  function handleConfirm() {
    if (isConfirmDisabled) return;
    isOpen = false;
    isChecked = false;
    onConfirm();
  }

  function handleCancel() {
    isOpen = false;
    isChecked = false;
    onCancel();
  }

  // Handle escape key and focus management
  $effect(() => {
    if (isOpen) {
      previousActiveElement = document.activeElement;

      if (dialogRef) {
        dialogRef.focus();
      }

      document.body.style.overflow = 'hidden';

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen) {
          e.preventDefault();
          handleCancel();
        }
      };

      window.addEventListener('keydown', handleEscape);

      return () => {
        window.removeEventListener('keydown', handleEscape);
        document.body.style.overflow = '';

        if (previousActiveElement instanceof HTMLElement) {
          previousActiveElement.focus();
        }
      };
    }
  });
</script>

{#if isOpen}
  <div
    class="modal modal-open"
    role="dialog"
    aria-modal="true"
    aria-labelledby="dialog-title"
    aria-describedby="dialog-message"
    transition:fade={{ duration: 200 }}
  >
    <!-- Backdrop -->
    <div
      role="presentation"
      class="modal-backdrop bg-black/50"
      onclick={handleCancel}
      onkeydown={(e) => {
        if (e.key === 'Escape') handleCancel();
      }}
      transition:fade={{ duration: 200 }}
    ></div>

    <!-- Dialog Content -->
    <div
      bind:this={dialogRef}
      tabindex="-1"
      class="modal-box w-full max-w-none m-0 rounded-none absolute top-0 md:relative md:max-w-md md:rounded-2xl"
      transition:fly={{ y: -50, duration: 200, opacity: 0 }}
    >
      <div class="flex gap-4">
        <div class="flex-shrink-0">
          <TriangleAlert class="w-6 h-6 text-{variant === 'danger' ? 'error' : variant}" />
        </div>
        <div class="flex-1 min-w-0">
          <h3 id="dialog-title" class="text-lg font-bold mb-2">{title}</h3>
          <p id="dialog-message" class="opacity-80 text-sm">{message}</p>

          {#if warningMessage}
            <div class="mt-4">
              <InlineAlert type="error" message={warningMessage} />
            </div>
          {/if}

          {#if requireCheckbox}
            <div class="mt-4">
              <label class="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  bind:checked={isChecked}
                  class="checkbox checkbox-sm"
                  aria-label={checkboxLabel}
                />
                <span class="text-sm opacity-90">{checkboxLabel}</span>
              </label>
            </div>
          {/if}
        </div>
      </div>

      <div class="modal-action mt-6">
        <button type="button" onclick={handleCancel} class="btn btn-ghost min-w-24">
          {cancelLabel}
        </button>
        <button
          type="button"
          onclick={handleConfirm}
          disabled={isConfirmDisabled}
          class="btn {variantClasses[variant]} min-w-24"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
