/**
 * Memory management for paginated image lists to prevents browser performance issues
 * By trimming images list to a max, and setting limitReached
 */

export const MAX_ITEMS_IN_MEMORY = 500;

/**
 * Returns the items trimmed to max allowed len, along with a limitReached boolean
 */
export function enforceMemoryLimit<T>(items: T[]): {
  items: T[];
  limitReached: boolean;
} {
  if (items.length <= MAX_ITEMS_IN_MEMORY) {
    return { items, limitReached: false };
  }

  return { items: items.slice(-MAX_ITEMS_IN_MEMORY), limitReached: true };
}

/**
 * Returns true when the item count is approaching the memory limit (90%+).
 */
export function isApproachingLimit(count: number): boolean {
  return count >= MAX_ITEMS_IN_MEMORY * 0.9;
}
