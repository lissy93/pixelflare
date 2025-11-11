/**
 * Search store - Simplified with proper Svelte 5 reactivity
 */

import { listImages } from '$lib/api/client';
import type { ImageResource } from '$shared/types';
import { handleError } from '$lib/utils/errors';
import { addRecentSearch } from '$lib/utils/search';

export type SortOption = 'relevance' | 'recent' | 'bytes';

export interface SearchFilters {
  album?: string;
  tags?: string[]; // Changed from tag (singular) to tags (plural array)
  dateFrom?: string; // ISO date string
  dateTo?: string; // ISO date string
}

const DEBOUNCE_MS = 300;
const SEARCH_LIMIT = 100;

/**
 * Parse search operators from query
 * Supports: "exact phrase", -exclude, field:value
 */
function parseSearchQuery(query: string): { cleaned: string; operators: string[] } {
  const operators: string[] = [];
  let cleaned = query;

  // Extract exact phrases (quoted strings)
  const exactPhrases = cleaned.match(/"([^"]+)"/g);
  if (exactPhrases) {
    exactPhrases.forEach((phrase) => {
      operators.push(`exact:${phrase.replace(/"/g, '')}`);
      cleaned = cleaned.replace(phrase, '');
    });
  }

  // Extract exclusions (-word)
  const exclusions = cleaned.match(/-\w+/g);
  if (exclusions) {
    exclusions.forEach((exclusion) => {
      operators.push(`exclude:${exclusion.substring(1)}`);
      cleaned = cleaned.replace(exclusion, '');
    });
  }

  // Extract field searches (field:value)
  const fieldSearches = cleaned.match(/(\w+):(\w+)/g);
  if (fieldSearches) {
    fieldSearches.forEach((field) => {
      operators.push(field);
      cleaned = cleaned.replace(field, '');
    });
  }

  return { cleaned: cleaned.trim(), operators };
}

class SearchStore {
  // Use $state.raw() for arrays to ensure mutations trigger reactivity
  results = $state.raw<ImageResource[]>([]);
  query = $state('');
  rawQuery = $state(''); // Query with operators
  loading = $state(false);
  error = $state<string | null>(null);
  filters = $state<SearchFilters>({});
  sort = $state<SortOption>('relevance');

  // Pagination
  hasMore = $state(false);
  cursor = $state<string | null>(null);

  // Metadata
  searchTime = $state<number>(0);
  totalResults = $state(0);

  private abortController: AbortController | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Search with debouncing
   */
  search(query: string, immediate = false, loadMore = false): void {
    this.rawQuery = query.trim();

    // Parse operators from query
    const { cleaned, operators: _operators } = parseSearchQuery(this.rawQuery);
    this.query = cleaned;

    this.error = null;

    // Clear existing timer
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    // If no query and no filters, clear results
    if (
      !this.query &&
      !this.filters.album &&
      (!this.filters.tags || this.filters.tags.length === 0)
    ) {
      this.results = [];
      this.loading = false;
      this.hasMore = false;
      this.cursor = null;
      return;
    }

    // Reset pagination if not loading more
    if (!loadMore) {
      this.cursor = null;
    }

    // Debounce or execute immediately
    if (immediate) {
      this.executeSearch(loadMore);
    } else {
      this.loading = true;
      this.debounceTimer = setTimeout(() => {
        this.executeSearch(loadMore);
      }, DEBOUNCE_MS);
    }
  }

  private async executeSearch(loadMore = false): Promise<void> {
    // Cancel previous request
    if (this.abortController) {
      this.abortController.abort();
    }

    this.abortController = new AbortController();
    this.loading = true;
    this.error = null;

    const startTime = performance.now();

    try {
      const sortBy = this.query ? this.sort : 'recent';

      const response = await listImages({
        search: this.query || undefined,
        album: this.filters.album,
        tag: this.filters.tags && this.filters.tags.length > 0 ? this.filters.tags : undefined,
        dateFrom: this.filters.dateFrom,
        dateTo: this.filters.dateTo,
        sort: sortBy,
        limit: SEARCH_LIMIT,
        cursor: loadMore ? this.cursor || undefined : undefined,
      });

      // Append or replace results
      if (loadMore) {
        this.results = [...this.results, ...response.data];
      } else {
        this.results = response.data;
      }

      this.hasMore = !!response.next_cursor;
      this.cursor = response.next_cursor || null;
      this.totalResults = loadMore ? this.results.length : response.data.length;
      this.searchTime = Math.round(performance.now() - startTime);

      // Add to recent searches if we have results and a query
      if (this.results.length > 0 && this.query && !loadMore) {
        addRecentSearch(this.rawQuery);
      }
    } catch (err) {
      // Ignore abort errors
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      handleError(err, {
        operation: this.query ? 'Search images' : 'List images',
        component: 'SearchStore',
      });
      this.error = err instanceof Error ? err.message : 'Search failed';
      if (!loadMore) {
        this.results = [];
      }
    } finally {
      this.loading = false;
      this.abortController = null;
    }
  }

  /**
   * Load more results (pagination)
   */
  loadMore(): void {
    if (this.hasMore && !this.loading) {
      this.search(this.rawQuery, true, true);
    }
  }

  /**
   * Update filters and trigger search
   */
  setFilters(filters: SearchFilters): void {
    this.filters = { ...filters };
    this.search(this.rawQuery, true);
  }

  /**
   * Clear a specific filter
   */
  clearFilter(key: keyof SearchFilters): void {
    const newFilters = { ...this.filters };
    delete newFilters[key];
    this.setFilters(newFilters);
  }

  /**
   * Set sort and trigger search
   */
  setSort(sort: SortOption): void {
    this.sort = sort;
    this.search(this.rawQuery, true);
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.filters = {};
    this.search(this.rawQuery, true);
  }

  /**
   * Reset all state
   */
  reset(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }

    this.query = '';
    this.rawQuery = '';
    this.results = [];
    this.error = null;
    this.filters = {};
    this.sort = 'relevance';
    this.loading = false;
    this.hasMore = false;
    this.cursor = null;
    this.searchTime = 0;
    this.totalResults = 0;
  }
}

export const searchStore = new SearchStore();
