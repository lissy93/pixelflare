/**
 * Request utilities for efficient API calls
 * - Request deduplication (prevent duplicate in-flight requests)
 * - LRU cache with TTL (100 entries, 5min expiry)
 * - Concurrency control (max 10 parallel requests)
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

interface InFlightRequest<T> {
  promise: Promise<T>;
  abortController: AbortController;
}

const CACHE_SIZE = 100;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CONCURRENT_REQUESTS = 10;

class RequestManager {
  private cache = new Map<string, CacheEntry<unknown>>();
  private inFlight = new Map<string, InFlightRequest<unknown>>();
  private activeRequests = 0;
  private queuedRequests: Array<() => void> = [];

  /**
   * Get cached data if available and not expired
   */
  private getCached<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const age = Date.now() - entry.timestamp;
    if (age > CACHE_TTL_MS) {
      this.cache.delete(key);
      return null;
    }

    // Move to end (LRU)
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.data as T;
  }

  /**
   * Set cache with LRU eviction
   */
  private setCache<T>(key: string, data: T): void {
    // Evict oldest if at capacity
    if (this.cache.size >= CACHE_SIZE) {
      const firstKey = this.cache.keys().next().value as string | undefined;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
    });
  }

  /**
   * Wait for available request slot
   */
  private async waitForSlot(): Promise<void> {
    if (this.activeRequests < MAX_CONCURRENT_REQUESTS) {
      this.activeRequests++;
      return;
    }

    return new Promise((resolve) => {
      this.queuedRequests.push(() => {
        this.activeRequests++;
        resolve();
      });
    });
  }

  /**
   * Release request slot and process queue
   */
  private releaseSlot(): void {
    this.activeRequests--;
    const next = this.queuedRequests.shift();
    if (next) next();
  }

  /**
   * Execute request with deduplication, caching, and concurrency control
   */
  async request<T>(
    key: string,
    fetcher: (signal: AbortSignal) => Promise<T>,
    options: { skipCache?: boolean } = {}
  ): Promise<T> {
    // Check cache first
    if (!options.skipCache) {
      const cached = this.getCached<T>(key);
      if (cached !== null) return cached;
    }

    // Check if request is already in-flight
    const existing = this.inFlight.get(key);
    if (existing) return existing.promise as Promise<T>;

    // Wait for available slot
    await this.waitForSlot();

    // Create new request
    const abortController = new AbortController();
    const promise = fetcher(abortController.signal)
      .then((data) => {
        // Cache result
        this.setCache(key, data);
        return data;
      })
      .finally(() => {
        // Cleanup
        this.inFlight.delete(key);
        this.releaseSlot();
      });

    this.inFlight.set(key, { promise, abortController });
    return promise;
  }

  /**
   * Batch multiple requests (execute all in parallel, respecting concurrency limits)
   */
  async batchRequest<T>(
    keys: string[],
    fetcher: (keys: string[], signal: AbortSignal) => Promise<T[]>,
    options: { skipCache?: boolean } = {}
  ): Promise<T[]> {
    const results: T[] = [];
    const keysToFetch: string[] = [];
    const keyIndexMap = new Map<string, number>();

    // Check cache for each key
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (!options.skipCache) {
        const cached = this.getCached<T>(key);
        if (cached !== null) {
          results[i] = cached;
          continue;
        }
      }
      keysToFetch.push(key);
      keyIndexMap.set(key, i);
    }

    // If all cached, return immediately
    if (keysToFetch.length === 0) return results;

    // Create batch key for deduplication
    const batchKey = `batch:${keysToFetch.join(',')}`;

    // Check if this exact batch is already in-flight
    const existing = this.inFlight.get(batchKey);
    if (existing) {
      const batchResults = (await existing.promise) as T[];
      // Merge with cached results
      keysToFetch.forEach((key, i) => {
        const resultIndex = keyIndexMap.get(key)!;
        results[resultIndex] = batchResults[i];
      });
      return results;
    }

    // Wait for available slot
    await this.waitForSlot();

    // Execute batch request
    const abortController = new AbortController();
    const promise = fetcher(keysToFetch, abortController.signal)
      .then((batchResults) => {
        // Cache each result
        keysToFetch.forEach((key, i) => {
          this.setCache(key, batchResults[i]);
        });
        return batchResults;
      })
      .finally(() => {
        this.inFlight.delete(batchKey);
        this.releaseSlot();
      });

    this.inFlight.set(batchKey, { promise, abortController });

    const batchResults = await promise;

    // Merge with cached results
    keysToFetch.forEach((key, i) => {
      const resultIndex = keyIndexMap.get(key)!;
      results[resultIndex] = batchResults[i];
    });

    return results;
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Clear specific cache entry
   */
  clearCacheEntry(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Abort all in-flight requests
   */
  abortAll(): void {
    for (const { abortController } of this.inFlight.values()) {
      abortController.abort();
    }
    this.inFlight.clear();
  }

  /**
   * Get cache age for a key (in milliseconds)
   */
  getCacheAge(key: string): number | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    return Date.now() - entry.timestamp;
  }
}

// Global instance
export const requestManager = new RequestManager();
