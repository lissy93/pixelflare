import { listTags } from '$lib/api/client';

/**
 * Shared tags store for autocomplete suggestions
 * Fetches tags once and caches them for all TagInput components
 */
class TagsStore {
  tags = $state<string[]>([]);
  loading = $state(false);
  loaded = $state(false);

  async fetch() {
    if (this.loaded || this.loading) return;

    this.loading = true;
    try {
      const response = await listTags();
      this.tags = response.data.map(t => t.tag);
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
