/**
 * Parallax scroll effect action
 *
 * Applies subtle parallax movement (10-20%) on scroll.
 * Automatically respects prefers-reduced-motion and accessibility settings.
 */

import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';

interface ParallaxOptions {
  /** Movement intensity (0-1). Default: 0.15 (15% movement) */
  intensity?: number;
  /** Movement direction: 'up' | 'down'. Default: 'up' */
  direction?: 'up' | 'down';
  /** Disable parallax below this viewport width. Default: 768px */
  disableBelow?: number;
}

export function parallax(node: HTMLElement, options: ParallaxOptions = {}) {
  const { intensity = 0.15, direction = 'up', disableBelow = 768 } = options;

  let ticking = false;
  let isEnabled = true;

  // Check if parallax should be disabled
  function checkIfEnabled() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const accessibilityReduceMotion = accessibilityStore.settings.reduceMotion;
    const isMobile = window.innerWidth < disableBelow;

    isEnabled = !prefersReducedMotion && !accessibilityReduceMotion && !isMobile;

    // Reset transform if disabled
    if (!isEnabled) {
      node.style.transform = '';
    }
  }

  function updateParallax() {
    if (!isEnabled) return;

    const rect = node.getBoundingClientRect();
    const viewportHeight = window.innerHeight;

    // Calculate element position relative to viewport (0 to 1)
    // 0 = top of element at bottom of viewport
    // 1 = bottom of element at top of viewport
    const elementTop = rect.top;
    const elementBottom = rect.bottom;
    const elementHeight = rect.height;

    // Only apply parallax if element is in viewport
    if (elementBottom > 0 && elementTop < viewportHeight) {
      // Calculate scroll progress through element (0 to 1)
      const scrollProgress = (viewportHeight - elementTop) / (viewportHeight + elementHeight);

      // Calculate translation amount
      const maxMovement = 100 * intensity; // Convert to percentage
      const movement = (scrollProgress - 0.5) * maxMovement * 2; // Center at 0.5
      const translateY = direction === 'up' ? -movement : movement;

      node.style.transform = `translateY(${translateY}px)`;
      node.style.willChange = 'transform';
    }

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(updateParallax);
      ticking = true;
    }
  }

  function onResize() {
    checkIfEnabled();
    if (isEnabled) updateParallax();
  }

  // Initialize
  checkIfEnabled();
  if (isEnabled) updateParallax();

  // Add event listeners
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Listen for reduced motion preference changes
  const motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionMediaQuery.addEventListener('change', checkIfEnabled);

  return {
    destroy() {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      motionMediaQuery.removeEventListener('change', checkIfEnabled);
      node.style.transform = '';
      node.style.willChange = '';
    },
    update(newOptions: ParallaxOptions) {
      // Reapply with new options by destroying and reinitializing
      Object.assign(options, newOptions);
      checkIfEnabled();
      if (isEnabled) updateParallax();
    },
  };
}
