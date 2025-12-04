/**
 * Fade-in animation action for elements entering the viewport
 *
 * Usage:
 *   <div use:fadeIn>Content</div>
 *   <div use:fadeIn={{ delay: 100, duration: 300 }}>Content</div>
 */

export interface FadeInOptions {
  /** Delay before animation starts (ms) */
  delay?: number;
  /** Animation duration (ms) */
  duration?: number;
  /** Intersection threshold (0-1) */
  threshold?: number;
  /** Only animate once */
  once?: boolean;
}

type FadeInParameter = FadeInOptions | undefined;

const DEFAULT_OPTIONS: Required<FadeInOptions> = {
  delay: 0,
  duration: 400,
  threshold: 0.1,
  once: true,
};

export function fadeIn(node: HTMLElement, options: FadeInParameter = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let observer: IntersectionObserver | null = null;
  let hasAnimated = false;
  let isFirstCheck = true;

  // Set initial styles
  node.style.opacity = '0';
  node.style.transform = 'translateY(10px)';
  node.style.transition = `opacity ${opts.duration}ms ease-out, transform ${opts.duration}ms ease-out`;

  const handleIntersection = (entries: IntersectionObserverEntry[]) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        if (opts.once && hasAnimated) return;

        // Only apply delay if element is initially visible on page load
        // If scrolled to later (isFirstCheck = false), animate immediately
        const effectiveDelay = isFirstCheck ? opts.delay : 0;
        isFirstCheck = false;

        setTimeout(() => {
          node.style.opacity = '1';
          node.style.transform = 'translateY(0)';
          hasAnimated = true;
        }, effectiveDelay);

        // Disconnect if only animating once
        if (opts.once && observer) {
          observer.disconnect();
        }
      } else if (!opts.once) {
        // Reset animation if not 'once'
        node.style.opacity = '0';
        node.style.transform = 'translateY(10px)';
      }
    });
  };

  // Create intersection observer
  observer = new IntersectionObserver(handleIntersection, {
    threshold: opts.threshold,
    rootMargin: '0px',
  });

  observer.observe(node);

  return {
    update(newOptions: FadeInParameter) {
      const newOpts = { ...DEFAULT_OPTIONS, ...newOptions };
      node.style.transition = `opacity ${newOpts.duration}ms ease-out, transform ${newOpts.duration}ms ease-out`;
    },

    destroy() {
      if (observer) {
        observer.disconnect();
        observer = null;
      }
    },
  };
}
