import { onMount } from 'svelte';

interface KeyboardNavigationOptions {
  onPrevious: () => void;
  onNext: () => void;
  onEscape?: () => void;
  isEnabled?: () => boolean;
}

/**
 * Composable for keyboard navigation with arrow keys
 * @param options Configuration for keyboard handlers
 */
export function useKeyboardNavigation(options: KeyboardNavigationOptions) {
  const { onPrevious, onNext, onEscape, isEnabled } = options;

  function handleKeydown(event: KeyboardEvent) {
    // Ignore if user is typing in an input/textarea
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }

    // Check if navigation is enabled (e.g., no modals open)
    if (isEnabled && !isEnabled()) {
      return;
    }

    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        onPrevious();
        break;
      case 'ArrowRight':
        event.preventDefault();
        onNext();
        break;
      case 'Escape':
        if (onEscape) {
          event.preventDefault();
          onEscape();
        }
        break;
    }
  }

  onMount(() => {
    window.addEventListener('keydown', handleKeydown);

    return () => {
      window.removeEventListener('keydown', handleKeydown);
    };
  });
}
