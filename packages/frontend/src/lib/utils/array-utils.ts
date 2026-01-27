/**
 * Array utilities for safe deduplication and merging
 */

/**
 * Deduplicate an array of objects by a key property
 * Returns a new array with duplicates removed, preserving the FIRST occurrence
 *
 * @param items - Array of items to deduplicate
 * @param keyFn - Function to extract the unique key from each item
 * @returns Deduplicated array
 *
 * @example
 * const images = [{id: 'a', name: 'foo'}, {id: 'a', name: 'bar'}, {id: 'b', name: 'baz'}];
 * deduplicateBy(images, (img) => img.id);
 * // Returns: [{id: 'a', name: 'foo'}, {id: 'b', name: 'baz'}]
 */
export function deduplicateBy<T>(items: T[], keyFn: (item: T) => string | number): T[] {
  const seen = new Set<string | number>();
  const result: T[] = [];

  for (const item of items) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}

/**
 * Safely merge two arrays, removing duplicates based on a key
 * Preserves order: existing items first, then new non-duplicate items
 * Also deduplicates within the incoming array itself
 *
 * @param existing - Existing array of items
 * @param incoming - New items to merge
 * @param keyFn - Function to extract the unique key from each item
 * @returns Merged array without duplicates
 *
 * @example
 * const existing = [{id: 'a'}, {id: 'b'}];
 * const incoming = [{id: 'b'}, {id: 'c'}, {id: 'c'}]; // 'b' and second 'c' are duplicates
 * mergeDeduped(existing, incoming, (img) => img.id);
 * // Returns: [{id: 'a'}, {id: 'b'}, {id: 'c'}]
 */
export function mergeDeduped<T>(
  existing: T[],
  incoming: T[],
  keyFn: (item: T) => string | number
): T[] {
  // Build set of existing keys for fast lookup
  const seenKeys = new Set(existing.map(keyFn));

  // Filter incoming to only include items not already present
  // Also deduplicate within incoming array itself
  const newItems = incoming.filter((item) => {
    const key = keyFn(item);
    if (seenKeys.has(key)) {
      console.warn(`[mergeDeduped] Duplicate key detected and filtered: ${String(key)}`);
      return false;
    }
    // Add to set so subsequent duplicates within incoming are also filtered
    seenKeys.add(key);
    return true;
  });

  return [...existing, ...newItems];
}
