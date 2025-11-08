import type Uppy from '@uppy/core';

/**
 * Global singleton uppy instance store
 * This allows the same uppy instance to be shared across pages
 * Prevents blob URL issues when navigating between pages
 */
class UppyStore {
  instance = $state<Uppy | null>(null);

  setInstance(uppy: Uppy | null) {
    this.instance = uppy;
  }

  getInstance() {
    return this.instance;
  }
}

export const uppyStore = new UppyStore();
