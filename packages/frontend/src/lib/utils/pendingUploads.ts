/**
 * Pending Uploads - localStorage tracking for upload completion recovery
 *
 * This utility tracks uploads that have completed file transfer but may not have
 * successfully called the /complete endpoint. It enables recovery on page reload.
 */

import { completeImageUpload } from '$lib/api/client';
import { handleError, handleWarn } from '$lib/utils/errors';
import { logger } from '$lib/utils/logger';

const STORAGE_KEY = 'pixflare_pending_uploads';
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours - matches cleanup job grace period

interface PendingUpload {
  imageId: string;
  timestamp: number;
}

/**
 * Get all pending uploads from localStorage
 */
function getPendingUploads(): PendingUpload[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const pending = JSON.parse(stored) as PendingUpload[];

    // Filter out stale entries (>24 hours old)
    const now = Date.now();
    const fresh = pending.filter((p) => now - p.timestamp < MAX_AGE_MS);

    // Update storage if we filtered anything out
    if (fresh.length !== pending.length) {
      if (fresh.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      }
    }

    return fresh;
  } catch {
    // Corrupted data - clear it
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

/**
 * Save pending uploads to localStorage
 */
function savePendingUploads(pending: PendingUpload[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  try {
    if (pending.length === 0) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
    }
  } catch (err) {
    handleError(err, {
      operation: 'save pending uploads to localStorage',
      component: 'pendingUploads',
    });
  }
}

/**
 * Add an image to pending uploads
 */
export function addPendingUpload(imageId: string): void {
  const pending = getPendingUploads();

  // Check if already tracked
  if (pending.some((p) => p.imageId === imageId)) {
    return;
  }

  pending.push({
    imageId,
    timestamp: Date.now(),
  });

  savePendingUploads(pending);
}

/**
 * Remove an image from pending uploads
 */
export function removePendingUpload(imageId: string): void {
  const pending = getPendingUploads();
  const filtered = pending.filter((p) => p.imageId !== imageId);

  if (filtered.length !== pending.length) {
    savePendingUploads(filtered);
  }
}

/**
 * Recover pending uploads by attempting to complete them
 * Call this on app initialization or upload page load
 *
 * Returns: { attempted: number, succeeded: number, failed: number }
 */
export async function recoverPendingUploads(): Promise<{
  attempted: number;
  succeeded: number;
  failed: number;
}> {
  const pending = getPendingUploads();

  if (pending.length === 0) {
    return { attempted: 0, succeeded: 0, failed: 0 };
  }

  logger.info(`[PendingUploads] Recovering ${pending.length} pending upload(s)`);

  let succeeded = 0;
  let failed = 0;

  // Process sequentially to avoid overwhelming the API
  for (const { imageId } of pending) {
    try {
      // Attempt to complete - this is idempotent on the backend
      await completeImageUpload(imageId);

      // Success - remove from pending
      removePendingUpload(imageId);
      succeeded++;

      logger.info(`[PendingUploads] Successfully completed ${imageId}`);
    } catch (err) {
      failed++;

      // Check if it's a 404 (image doesn't exist) or 400 (already completed)
      // In these cases, remove from pending as recovery is not needed
      const is404or400 =
        err &&
        typeof err === 'object' &&
        'status' in err &&
        (err.status === 404 || err.status === 400);

      if (is404or400) {
        removePendingUpload(imageId);
        console.info(
          `[PendingUploads] Image ${imageId} already completed or deleted, removed from pending`
        );
      } else {
        // Keep in pending for next recovery attempt
        handleWarn(err, {
          operation: `recover pending upload ${imageId}`,
          component: 'pendingUploads',
        });
      }
    }
  }

  logger.info(`[PendingUploads] Recovery complete: ${succeeded} succeeded, ${failed} failed`);

  return { attempted: pending.length, succeeded, failed };
}

/**
 * Clear all pending uploads (for testing or manual cleanup)
 */
export function clearPendingUploads(): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
}
