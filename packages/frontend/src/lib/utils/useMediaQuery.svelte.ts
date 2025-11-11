import { onMount } from 'svelte';

/**
 * Reactive media query hook
 * @param query Media query string (e.g., '(min-width: 1024px)')
 * @returns Reactive state that updates when media query matches/unmatches
 */
export function useMediaQuery(query: string) {
  let matches = $state(false);

  onMount(() => {
    // Server-side guard
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia(query);
    matches = mediaQuery.matches;

    const handler = (e: MediaQueryListEvent) => {
      matches = e.matches;
    };

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handler);
      return () => mediaQuery.removeListener(handler);
    }
  });

  return {
    get matches() {
      return matches;
    },
  };
}

/**
 * Check if viewport is desktop size (lg breakpoint: 1024px)
 */
export function useIsDesktop() {
  return useMediaQuery('(min-width: 1024px)');
}
