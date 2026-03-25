/**
 * Search utilities for managing recent searches and search history
 */

import { handleWarn } from './errors';

const RECENT_SEARCHES_KEY = 'pixflare_recent_searches';
const MAX_RECENT_SEARCHES = 10;

export interface RecentSearch {
  query: string;
  timestamp: number;
}

/**
 * Get recent searches from localStorage
 */
export function getRecentSearches(): RecentSearch[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

/**
 * Add a search query to recent searches
 */
export function addRecentSearch(query: string): void {
  if (typeof window === 'undefined' || !query.trim()) return;

  try {
    const recent = getRecentSearches();

    // Remove existing entry if present
    const filtered = recent.filter((s) => s.query.toLowerCase() !== query.toLowerCase());

    // Add new entry at the beginning
    const updated = [{ query: query.trim(), timestamp: Date.now() }, ...filtered].slice(
      0,
      MAX_RECENT_SEARCHES
    );

    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch (error) {
    handleWarn(error, { operation: 'Save recent search', component: 'search' });
  }
}

/**
 * Clear all recent searches
 */
export function clearRecentSearches(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch (error) {
    handleWarn(error, { operation: 'Clear recent searches', component: 'search' });
  }
}

/**
 * Remove a specific search from recent searches
 */
export function removeRecentSearch(query: string): void {
  if (typeof window === 'undefined') return;

  try {
    const recent = getRecentSearches();
    const updated = recent.filter((s) => s.query !== query);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch (error) {
    handleWarn(error, { operation: 'Remove recent search', component: 'search' });
  }
}
