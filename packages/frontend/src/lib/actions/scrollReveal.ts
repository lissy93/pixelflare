/**
 * Enhanced scroll reveal action with stagger support
 *
 * Reveals elements as they enter the viewport with fade + slide animation.
 * Supports staggered animations for child elements.
 */

import { accessibilityStore } from '$lib/stores/ui-state/accessibility.svelte';

interface ScrollRevealOptions {
  /** Delay before animation starts (ms). Default: 0 */
  delay?: number;
  /** Animation duration (ms). Default: 600 */
  duration?: number;
  /** Intersection threshold (0-1). Default: 0.1 */
  threshold?: number;
  /** Trigger animation only once. Default: true */
  once?: boolean;
  /** Translate Y distance (px). Default: 20 */
  translateY?: number;
  /** Stagger delay for children (ms). Default: 0 (no stagger) */
  stagger?: number;
  /** Child selector for stagger. Default: null */
  staggerSelector?: string;
}

export function scrollReveal(node: HTMLElement, options: ScrollRevealOptions = {}) {
  // Skip if server-side rendering
  if (typeof window === 'undefined') {
    return { destroy() {} };
  }

  const {
    delay = 0,
    duration = 600,
    threshold = 0.1,
    once = true,
    translateY = 20,
    stagger = 0,
    staggerSelector = null,
  } = options;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const accessibilityReduceMotion = accessibilityStore.settings.reduceMotion;

  // If reduced motion is preferred, show immediately without animation
  if (prefersReducedMotion || accessibilityReduceMotion) {
    node.style.opacity = '1';
    node.style.transform = 'none';
    return { destroy() {} };
  }

  // Handle stagger for children
  let children: HTMLElement[] = [];
  if (stagger > 0 && staggerSelector) {
    children = Array.from(node.querySelectorAll(staggerSelector));
    children.forEach((child, index) => {
      const childEl = child as HTMLElement;
      childEl.style.opacity = '0';
      childEl.style.transform = `translateY(${translateY}px)`;
      childEl.style.transition = `opacity ${duration}ms ease-out, transform ${duration}ms ease-out`;
      childEl.style.transitionDelay = `${delay + index * stagger}ms`;
    });
    // Don't hide parent when using stagger children
  } else {
    // Set initial hidden state only if not using stagger
    node.style.opacity = '0';
    node.style.transform = `translateY(${translateY}px)`;
    node.style.transition = `opacity ${duration}ms ease-out, transform ${duration}ms ease-out`;
    node.style.transitionDelay = `${delay}ms`;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // Reveal the element
          if (children.length > 0) {
            // Stagger children
            children.forEach((child) => {
              const childEl = child as HTMLElement;
              childEl.style.opacity = '1';
              childEl.style.transform = 'translateY(0)';
            });
          } else {
            // Single element
            node.style.opacity = '1';
            node.style.transform = 'translateY(0)';
          }

          // Unobserve if once is true
          if (once) {
            observer.unobserve(node);
          }
        } else if (!once) {
          // Hide again if not once
          if (children.length > 0) {
            children.forEach((child) => {
              const childEl = child as HTMLElement;
              childEl.style.opacity = '0';
              childEl.style.transform = `translateY(${translateY}px)`;
            });
          } else {
            node.style.opacity = '0';
            node.style.transform = `translateY(${translateY}px)`;
          }
        }
      });
    },
    { threshold }
  );

  observer.observe(node);

  return {
    destroy() {
      observer.disconnect();
    },
  };
}
