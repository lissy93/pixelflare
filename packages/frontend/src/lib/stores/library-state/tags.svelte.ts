import { listTags } from '$lib/api/client';
import type { TagResource } from '$shared/types';

class TagsStore {
  tags = $state<TagResource[]>([]);
  loading = $state(false);
  loaded = $state(false);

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
      console.warn('Failed to load tags:', err);
    } finally {
      this.loading = false;
    }
  }

  /** Seed store with SSR data to avoid a client-side re-fetch */
  seed(tags: TagResource[]) {
    if (this.loaded) return;
    this.tags = tags;
    this.loaded = true;
  }

  /** Force refresh (after mutations) */
  async refresh() {
    this.loaded = false;
    this.loading = false;
    await this.fetch();
  }

  get count() {
    return this.tags.length;
  }
}

export const tagsStore = new TagsStore();
