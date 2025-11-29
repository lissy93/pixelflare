/**
 * Memory Management Utilities
 *
 * Provides safeguards to prevent browser crashes with large datasets
 */

export const MAX_ITEMS_IN_MEMORY = 500;

/**
 * Enforces maximum items in memory, keeping the most recent items
 * Shows a warning toast if limit is reached
 */
export function enforceMemoryLimit<T>(
  items: T[],
  maxItems: number = MAX_ITEMS_IN_MEMORY,
  showWarning: boolean = true
): { items: T[]; limitReached: boolean } {
  if (items.length <= maxItems) {
    return { items, limitReached: false };
  }

  // Keep most recent items (assuming they're appended in chronological order)
  const trimmedItems = items.slice(-maxItems);

  if (showWarning) {
    console.warn(
      `Memory limit reached: Displaying last ${maxItems} items. Use filters to narrow results.`
    );
  }

  return { items: trimmedItems, limitReached: true };
}

/**
 * Checks if loading more items would exceed memory limit
 */
export function canLoadMore(currentCount: number, maxItems: number = MAX_ITEMS_IN_MEMORY): boolean {
  return currentCount < maxItems;
}

/**
 * Gets a warning message when approaching memory limit
 */
export function getMemoryWarning(
  currentCount: number,
  maxItems: number = MAX_ITEMS_IN_MEMORY
): string | null {
  if (currentCount >= maxItems) {
    return `Displaying last ${maxItems} items. Use filters to find specific images.`;
  }

  if (currentCount >= maxItems * 0.8) {
    return `Approaching limit (${currentCount}/${maxItems} items). Consider using filters.`;
  }

  return null;
}
