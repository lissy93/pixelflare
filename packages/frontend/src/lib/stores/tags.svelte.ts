import { listTags } from '$lib/api/client';
import type { TagResource } from '$shared/types';

/**
 * Shared tags store for autocomplete suggestions
 * Fetches tags once and caches them for all TagInput components
 */
class TagsStore {
  tags = $state<TagResource[]>([]);
  loading = $state(false);
  loaded = $state(false);

  // Computed property for just tag strings (for autocomplete)
  get tagStrings() {
    return this.tags.map((t) => t.tag);
  }

  async fetch() {
    if (this.loaded || this.loading) return;

    this.loading = true;
    try {
      const response = await listTags();
      this.tags = response.data;
      this.loaded = true;
    } catch (err) {
      // Silently fail - tags are optional for functionality
      console.warn('Failed to load tags for autocomplete:', err);
    } finally {
      this.loading = false;
    }
  }

  reset() {
    this.tags = [];
    this.loaded = false;
    this.loading = false;
  }
}

export const tagsStore = new TagsStore();
