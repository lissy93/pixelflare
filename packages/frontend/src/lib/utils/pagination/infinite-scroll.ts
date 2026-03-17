/**
 * Infinite scroll util for the image lists
 *
 * Sets up a scroll-based pre-fetch listener
 * to trigger loading of next batch of images as user getts towards end of page
 * It's used as part of pagination in all image lists / ImageViewContainer
 * Call from `onMount` and return the cleanup function.
 *
 * @param shouldLoad - Returns true if loading is currently allowed
 * @param onTrigger - Called when the scroll threshold is reached
 * @param threshold - Scroll percentage to trigger at (0-1, default 0.85)
 * @returns Cleanup function to remove the scroll listener
 */
export function setupInfiniteScroll(
  shouldLoad: () => boolean,
  onTrigger: () => void,
  threshold = 0.8,
): () => void {
  const handleScroll = () => {
    if (!shouldLoad()) return;

    const scrollPercentage =
      (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;

    if (scrollPercentage > threshold) {
      onTrigger();
    }
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  return () => window.removeEventListener('scroll', handleScroll);
}
