<script lang="ts">
  import { X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { t, m } from '$lib/utils/language';
  import { fly, fade } from 'svelte/transition';

  interface Props {
    isOpen: boolean;
    title: string;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    onClose: () => void;
    children: Snippet;
    actions?: Snippet;
  }

  const {
    isOpen = $bindable(),
    title,
    maxWidth = 'xl',
    onClose,
    children,
    actions,
  }: Props = $props();

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  let modalRef = $state<HTMLDivElement>();
  let previousActiveElement: Element | null = null;

  // Handle browser back button and escape key to close modal
  $effect(() => {
    if (isOpen) {
      // Store the previously focused element
      previousActiveElement = document.activeElement;

      // Push a new history state when modal opens
      window.history.pushState({ modal: true }, '');

      // Focus the modal for accessibility
      if (modalRef) {
        modalRef.focus();
      }

      // Prevent body scroll
      document.body.style.overflow = 'hidden';

      const handlePopState = (e: PopStateEvent) => {
        if (isOpen) {
          e.preventDefault();
          onClose();
        }
      };

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && isOpen) {
          e.preventDefault();
          onClose();
        }
      };

      window.addEventListener('popstate', handlePopState);
      window.addEventListener('keydown', handleEscape);

      return () => {
        window.removeEventListener('popstate', handlePopState);
        window.removeEventListener('keydown', handleEscape);

        // Restore body scroll
        document.body.style.overflow = '';

        // Restore focus to previous element
        if (previousActiveElement instanceof HTMLElement) {
          previousActiveElement.focus();
        }

        // Clean up history if modal is still open
        if (isOpen && window.history.state?.modal) {
          window.history.back();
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
    aria-labelledby="modal-title"
    transition:fade={{ duration: 200 }}
  >
    <!-- Backdrop -->
    <div
      role="presentation"
      class="modal-backdrop bg-black/50 hidden md:block"
      onclick={onClose}
      onkeydown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      transition:fade={{ duration: 200 }}
    ></div>

    <!-- Modal Content -->
    <div
      bind:this={modalRef}
      tabindex="-1"
      class="modal-box w-full h-full max-w-none max-h-full m-0 rounded-none md:w-auto md:h-auto md:{maxWidthClasses[
        maxWidth
      ]} md:max-h-[90vh] md:m-auto md:rounded-2xl"
      transition:fly={{ y: 300, duration: 250, opacity: 0.5 }}
    >
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2 id="modal-title" class="text-2xl font-bold flex-1 min-w-0">{title}</h2>
        <button
          type="button"
          onclick={onClose}
          class="btn btn-ghost btn-sm btn-circle flex-shrink-0"
          aria-label={t(m.common_closeModal)}
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Content -->
      <div class="space-y-5 overflow-visible max-h-[calc(100vh-12rem)] md:max-h-[calc(90vh-12rem)]">
        {@render children()}
      </div>

      <!-- Actions -->
      {#if actions}
        <div class="flex flex-wrap gap-3 justify-end pt-2 mt-6">
          {@render actions()}
        </div>
      {/if}
    </div>
  </div>
{/if}
